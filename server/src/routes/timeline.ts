import express from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { AiError, simulateMerge, simulateTimeline } from '../services/ai.js';
import { detectParadoxes } from '../services/paradox.js';
import { io } from '../index.js';

const router = express.Router();

// Get all timelines for user (?archived=true lists the archived ones instead)
router.get('/list', authenticate, async (req: AuthRequest, res) => {
  try {
    const timelines = await prisma.timeline.findMany({
      where: {
        userId: req.userId!,
        isArchived: req.query.archived === 'true',
      },
      include: {
        posts: {
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: { posts: true, childTimelines: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(timelines);
  } catch (error) {
    console.error('List timelines error:', error);
    res.status(500).json({ error: 'Failed to fetch timelines' });
  }
});

// Get single timeline
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const timeline = await prisma.timeline.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId!,
      },
      include: {
        posts: {
          orderBy: { createdAt: 'asc' },
        },
        parentTimeline: true,
        childTimelines: true,
      },
    });

    if (!timeline) {
      return res.status(404).json({ error: 'Timeline not found' });
    }

    res.json(timeline);
  } catch (error) {
    console.error('Get timeline error:', error);
    res.status(500).json({ error: 'Failed to fetch timeline' });
  }
});

// Create timeline
router.post('/create', authenticate, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      name: z.string().trim().max(100).optional(),
      parentTimelineId: z.string().optional(),
      colorCode: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    });

    const data = schema.parse(req.body);

    if (data.parentTimelineId) {
      const parent = await prisma.timeline.findFirst({
        where: { id: data.parentTimelineId, userId: req.userId! },
        select: { id: true },
      });
      if (!parent) {
        return res.status(404).json({ error: 'Parent timeline not found' });
      }
    }

    const timeline = await prisma.timeline.create({
      data: {
        userId: req.userId!,
        name: data.name,
        parentTimelineId: data.parentTimelineId,
        colorCode: data.colorCode || '#2B3532',
      },
    });

    res.status(201).json(timeline);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create timeline' });
  }
});

// Split timeline (create branches from decision point)
router.post('/split', authenticate, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      postId: z.string(),
      selectedOptions: z.array(z.string().trim().min(1).max(300)).min(2).max(6),
    });

    const { postId, selectedOptions } = schema.parse(req.body);

    // Fetch post and user data
    const post = await prisma.post.findFirst({
      where: {
        id: postId,
        userId: req.userId!,
        isDecisionPoint: true,
      },
      include: {
        timeline: true,
        user: {
          include: {
            posts: {
              take: 20,
              orderBy: { createdAt: 'desc' },
            },
          },
        },
      },
    });

    if (!post) {
      return res.status(404).json({ error: 'Decision point post not found' });
    }

    // A decision point splits once; guards against double-submits re-running the AI
    const alreadySplit = await prisma.timeline.findFirst({
      where: { splitPointPostId: postId, userId: req.userId! },
      select: { id: true },
    });
    if (alreadySplit) {
      return res.status(409).json({ error: 'This decision point has already been split' });
    }

    // Run the AI simulations first (slow, no DB writes)...
    const simulations = await Promise.all(
      selectedOptions.map((option) =>
        simulateTimeline({
          originalPost: post.content,
          decision: option,
          userContext: {
            personality: post.user.personalityProfile || {},
            recentPosts: post.user.posts.map(p => p.content),
            interests: [],
            friends: [],
          },
          startDate: post.createdAt,
        })
      )
    );

    // ...then write everything atomically, so a failure never leaves half a split behind
    const newTimelines = await prisma.$transaction(async (tx) => {
      const created = [];
      for (const [i, simulation] of simulations.entries()) {
        const timeline = await tx.timeline.create({
          data: {
            userId: req.userId!,
            parentTimelineId: post.timelineId,
            splitPointPostId: postId,
            name: selectedOptions[i].slice(0, 100),
            probabilityScore: simulation.probability,
            colorCode: generateTimelineColor(),
            vitalityScore: 1.0,
            metadata: toJson(simulation),
          },
        });

        await tx.post.createMany({
          data: simulation.posts.map((p) => ({
            timelineId: timeline.id,
            userId: req.userId!,
            content: p.content,
            createdAt: toPostDate(p.date),
          })),
        });

        await tx.timelineEdge.create({
          data: {
            fromTimelineId: post.timelineId,
            toTimelineId: timeline.id,
            relationshipType: 'split',
          },
        });

        created.push(timeline);
      }
      return created;
    });

    // Check for paradoxes
    await detectParadoxes(req.userId!);

    // Emit real-time event
    io.to(`user:${req.userId}`).emit('timeline-split', { timelines: newTimelines });

    res.json({ timelines: newTimelines });
  } catch (error: any) {
    console.error('Split timeline error:', error);
    if (error instanceof AiError) {
      return res.status(502).json({ error: error.message });
    }
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to split timeline' });
  }
});

// Merge preview
router.post('/merge-preview', authenticate, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      timelineIds: z.array(z.string()).min(2).max(6),
    });

    const { timelineIds } = schema.parse(req.body);

    // Fetch timelines
    const timelines = await prisma.timeline.findMany({
      where: {
        id: { in: timelineIds },
        userId: req.userId!,
      },
      include: {
        posts: true,
      },
    });

    if (timelines.length !== new Set(timelineIds).size) {
      return res.status(404).json({ error: 'Some timelines not found' });
    }

    const preview = await simulateMerge(timelines);

    res.json(preview);
  } catch (error: any) {
    if (error instanceof AiError) {
      return res.status(502).json({ error: error.message });
    }
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to generate merge preview' });
  }
});

// Merge commit
router.post('/merge-commit', authenticate, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      timelineIds: z.array(z.string()).min(2).max(6),
      mergedName: z.string().trim().max(100).optional(),
    });

    const { timelineIds, mergedName } = schema.parse(req.body);

    // Fetch timelines
    const timelines = await prisma.timeline.findMany({
      where: {
        id: { in: timelineIds },
        userId: req.userId!,
        isArchived: false,
      },
      include: {
        posts: true,
      },
    });

    if (timelines.length !== new Set(timelineIds).size) {
      return res.status(404).json({ error: 'Some timelines not found' });
    }

    // The AI writes the merged reality before anything is changed
    const mergedContent = await simulateMerge(timelines);

    const mergedTimeline = await prisma.$transaction(async (tx) => {
      const merged = await tx.timeline.create({
        data: {
          userId: req.userId!,
          name: mergedName || 'Merged Timeline',
          colorCode: generateTimelineColor(),
          probabilityScore: timelines.reduce((sum, t) => sum + t.probabilityScore, 0) / timelines.length,
          metadata: toJson({
            mergedFrom: timelineIds,
            summary: mergedContent.summary,
            posts: mergedContent.posts,
          }),
        },
      });

      // Archive original timelines
      await tx.timeline.updateMany({
        where: { id: { in: timelineIds }, userId: req.userId! },
        data: { isArchived: true },
      });

      await tx.timelineEdge.createMany({
        data: timelineIds.map(id => ({
          fromTimelineId: id,
          toTimelineId: merged.id,
          relationshipType: 'merge',
        })),
      });

      await tx.post.createMany({
        data: mergedContent.posts.map((p) => ({
          timelineId: merged.id,
          userId: req.userId!,
          content: p.content,
          createdAt: toPostDate(p.date),
        })),
      });

      return merged;
    });

    res.json({ timeline: mergedTimeline });
  } catch (error: any) {
    if (error instanceof AiError) {
      return res.status(502).json({ error: error.message });
    }
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    console.error('Merge timelines error:', error);
    res.status(500).json({ error: 'Failed to merge timelines' });
  }
});

// Archive a timeline and every timeline that branched from it
router.post('/:id/archive', authenticate, async (req: AuthRequest, res) => {
  try {
    const timeline = await prisma.timeline.findFirst({
      where: { id: req.params.id, userId: req.userId! },
      select: { id: true },
    });
    if (!timeline) {
      return res.status(404).json({ error: 'Timeline not found' });
    }

    const prime = await findPrimeTimeline(req.userId!);
    if (prime?.id === timeline.id) {
      return res.status(400).json({ error: "Your prime timeline can't be archived" });
    }

    const ids = await collectBranch(req.userId!, timeline.id);
    await prisma.timeline.updateMany({
      where: { id: { in: ids }, userId: req.userId! },
      data: { isArchived: true },
    });

    res.json({ archived: ids });
  } catch (error) {
    console.error('Archive timeline error:', error);
    res.status(500).json({ error: 'Failed to archive timeline' });
  }
});

// Restore an archived timeline and its archived branches
router.post('/:id/restore', authenticate, async (req: AuthRequest, res) => {
  try {
    const timeline = await prisma.timeline.findFirst({
      where: { id: req.params.id, userId: req.userId!, isArchived: true },
      select: { id: true },
    });
    if (!timeline) {
      return res.status(404).json({ error: 'Archived timeline not found' });
    }

    const ids = await collectBranch(req.userId!, timeline.id);
    await prisma.timeline.updateMany({
      where: { id: { in: ids }, userId: req.userId! },
      data: { isArchived: false },
    });

    res.json({ restored: ids });
  } catch (error) {
    console.error('Restore timeline error:', error);
    res.status(500).json({ error: 'Failed to restore timeline' });
  }
});

// Onboarding split (special endpoint for first-time users)
router.post('/onboarding-split', authenticate, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      decision: z.enum(['red_pill', 'blue_pill']),
    });

    const { decision } = schema.parse(req.body);

    const primeTimeline = await findPrimeTimeline(req.userId!);

    if (!primeTimeline) {
      return res.status(404).json({ error: 'Prime timeline not found' });
    }

    // Idempotent: if the onboarding split already happened (refresh, double-click,
    // retry), return the existing timelines instead of paying for new simulations
    const existing = await prisma.timeline.findMany({
      where: {
        userId: req.userId!,
        parentTimelineId: primeTimeline.id,
        name: { in: ['Timeline Alpha', 'Timeline Beta'] },
      },
      include: { posts: true },
    });
    const existingAlpha = existing.find(t => t.name === 'Timeline Alpha');
    const existingBeta = existing.find(t => t.name === 'Timeline Beta');
    if (existingAlpha && existingBeta) {
      const { posts: alphaPosts, ...alpha } = existingAlpha;
      const { posts: betaPosts, ...beta } = existingBeta;
      return res.json({
        timelineAlpha: alpha,
        timelineBeta: beta,
        simulatedPosts: [...alphaPosts, ...betaPosts],
      });
    }

    // Generate both timelines
    const [timelineAlpha, timelineBeta] = await Promise.all([
      simulateTimeline({
        originalPost: 'You are at a crossroads. What do you choose?',
        decision: decision === 'red_pill' ? 'Take the red pill' : 'Take the blue pill',
        userContext: { personality: {}, recentPosts: [], interests: [], friends: [] },
      }),
      simulateTimeline({
        originalPost: 'You are at a crossroads. What do you choose?',
        decision: decision === 'red_pill' ? 'Take the blue pill' : 'Take the red pill',
        userContext: { personality: {}, recentPosts: [], interests: [], friends: [] },
      }),
    ]);

    const { alpha, beta } = await prisma.$transaction(async (tx) => {
      const alpha = await tx.timeline.create({
        data: {
          userId: req.userId!,
          parentTimelineId: primeTimeline.id,
          name: 'Timeline Alpha',
          colorCode: decision === 'red_pill' ? '#E2503F' : '#34B2D4',
          probabilityScore: timelineAlpha.probability,
          metadata: toJson(timelineAlpha),
        },
      });

      const beta = await tx.timeline.create({
        data: {
          userId: req.userId!,
          parentTimelineId: primeTimeline.id,
          name: 'Timeline Beta',
          colorCode: decision === 'red_pill' ? '#34B2D4' : '#E2503F',
          probabilityScore: timelineBeta.probability,
          metadata: toJson(timelineBeta),
        },
      });

      await tx.post.createMany({
        data: [
          ...timelineAlpha.posts.map((p) => ({
            timelineId: alpha.id,
            userId: req.userId!,
            content: p.content,
            createdAt: toPostDate(p.date),
          })),
          ...timelineBeta.posts.map((p) => ({
            timelineId: beta.id,
            userId: req.userId!,
            content: p.content,
            createdAt: toPostDate(p.date),
          })),
        ],
      });

      await tx.timelineEdge.createMany({
        data: [alpha, beta].map(t => ({
          fromTimelineId: primeTimeline.id,
          toTimelineId: t.id,
          relationshipType: 'split',
        })),
      });

      return { alpha, beta };
    });

    res.json({
      timelineAlpha: alpha,
      timelineBeta: beta,
      simulatedPosts: [...timelineAlpha.posts, ...timelineBeta.posts],
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    if (error instanceof AiError) {
      return res.status(502).json({ error: error.message });
    }
    console.error('Onboarding split error:', error);
    res.status(500).json({ error: 'Failed to create onboarding split' });
  }
});

// Helper functions
function generateTimelineColor(): string {
  // Stereograph inks: red and cyan plates first, extra inks for wider splits
  const colors = ['#E2503F', '#34B2D4', '#C7951C', '#6D5BD0', '#3E8E6A'];
  return colors[Math.floor(Math.random() * colors.length)];
}

/** The prime timeline is the user's first root timeline, created at signup. */
export function findPrimeTimeline(userId: string) {
  return prisma.timeline.findFirst({
    where: { userId, parentTimelineId: null },
    orderBy: { createdAt: 'asc' },
  });
}

/** A timeline's id plus the ids of everything that branched from it, at any depth. */
async function collectBranch(userId: string, rootId: string): Promise<string[]> {
  const all = await prisma.timeline.findMany({
    where: { userId },
    select: { id: true, parentTimelineId: true },
  });
  const ids = [rootId];
  for (let i = 0; i < ids.length; i++) {
    for (const t of all) {
      if (t.parentTimelineId === ids[i] && !ids.includes(t.id)) ids.push(t.id);
    }
  }
  return ids;
}

/** AI-generated dates can be missing or malformed; never let one break an insert. */
function toPostDate(value: unknown): Date {
  const date = new Date(typeof value === 'string' || typeof value === 'number' ? value : NaN);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

export default router;
