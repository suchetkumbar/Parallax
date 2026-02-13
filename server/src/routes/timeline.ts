import express from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { simulateTimeline } from '../services/ai.js';
import { detectParadoxes } from '../services/paradox.js';
import { io } from '../index.js';

const router = express.Router();

// Get all timelines for user
router.get('/list', authenticate, async (req: AuthRequest, res) => {
  try {
    const timelines = await prisma.timeline.findMany({
      where: {
        userId: req.userId!,
        isArchived: false,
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
      name: z.string().optional(),
      parentTimelineId: z.string().optional(),
      colorCode: z.string().optional(),
    });

    const data = schema.parse(req.body);

    const timeline = await prisma.timeline.create({
      data: {
        userId: req.userId!,
        name: data.name,
        parentTimelineId: data.parentTimelineId,
        colorCode: data.colorCode || '#00F5FF',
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
      selectedOptions: z.array(z.string()).min(2),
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

    // Generate timelines for each option
    const newTimelines = await Promise.all(
      selectedOptions.map(async (option) => {
        const simulationResult = await simulateTimeline({
          originalPost: post.content,
          decision: option,
          userContext: {
            personality: post.user.personalityProfile || {},
            recentPosts: post.user.posts.map(p => p.content),
            interests: [],
            friends: [],
          },
        });

        // Create timeline
        const timeline = await prisma.timeline.create({
          data: {
            userId: req.userId!,
            parentTimelineId: post.timelineId,
            splitPointPostId: postId,
            probabilityScore: simulationResult.probability,
            colorCode: generateTimelineColor(),
            vitalityScore: 1.0,
            metadata: simulationResult,
          },
        });

        // Create simulated posts
        await prisma.post.createMany({
          data: simulationResult.posts.map((p: any) => ({
            timelineId: timeline.id,
            userId: req.userId!,
            content: p.content,
            createdAt: new Date(p.date),
          })),
        });

        // Create timeline edge
        await prisma.timelineEdge.create({
          data: {
            fromTimelineId: post.timelineId,
            toTimelineId: timeline.id,
            relationshipType: 'split',
          },
        });

        return timeline;
      })
    );

    // Check for paradoxes
    await detectParadoxes(req.userId!);

    // Emit real-time event
    io.to(`user:${req.userId}`).emit('timeline-split', { timelines: newTimelines });

    res.json({ timelines: newTimelines });
  } catch (error: any) {
    console.error('Split timeline error:', error);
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
      timelineIds: z.array(z.string()).min(2),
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

    if (timelines.length !== timelineIds.length) {
      return res.status(404).json({ error: 'Some timelines not found' });
    }

    // Generate merge preview using AI
    const preview = await generateMergePreview(timelines);

    res.json(preview);
  } catch (error: any) {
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
      timelineIds: z.array(z.string()).min(2),
      mergedName: z.string().optional(),
    });

    const { timelineIds, mergedName } = schema.parse(req.body);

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

    if (timelines.length !== timelineIds.length) {
      return res.status(404).json({ error: 'Some timelines not found' });
    }

    // Generate merged timeline content
    const mergedContent = await generateMergePreview(timelines);

    // Create merged timeline
    const mergedTimeline = await prisma.timeline.create({
      data: {
        userId: req.userId!,
        name: mergedName || 'Merged Timeline',
        colorCode: generateTimelineColor(),
        probabilityScore: timelines.reduce((sum, t) => sum + t.probabilityScore, 0) / timelines.length,
        metadata: mergedContent,
      },
    });

    // Archive original timelines
    await prisma.timeline.updateMany({
      where: { id: { in: timelineIds } },
      data: { isArchived: true },
    });

    // Create edges
    await prisma.timelineEdge.createMany({
      data: timelineIds.map(id => ({
        fromTimelineId: id,
        toTimelineId: mergedTimeline.id,
        relationshipType: 'merge',
      })),
    });

    // Create merged posts
    if (mergedContent.posts) {
      await prisma.post.createMany({
        data: mergedContent.posts.map((p: any) => ({
          timelineId: mergedTimeline.id,
          userId: req.userId!,
          content: p.content,
          createdAt: new Date(p.date || new Date()),
        })),
      });
    }

    res.json({ timeline: mergedTimeline });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to merge timelines' });
  }
});

// Onboarding split (special endpoint for first-time users)
router.post('/onboarding-split', authenticate, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      decision: z.enum(['red_pill', 'blue_pill']),
    });

    const { decision } = schema.parse(req.body);

    // Get user's prime timeline
    const primeTimeline = await prisma.timeline.findFirst({
      where: {
        userId: req.userId!,
        parentTimelineId: null,
      },
    });

    if (!primeTimeline) {
      return res.status(404).json({ error: 'Prime timeline not found' });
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

    // Create timelines
    const alpha = await prisma.timeline.create({
      data: {
        userId: req.userId!,
        parentTimelineId: primeTimeline.id,
        name: 'Timeline Alpha',
        colorCode: '#00F5FF',
        probabilityScore: timelineAlpha.probability,
        metadata: timelineAlpha,
      },
    });

    const beta = await prisma.timeline.create({
      data: {
        userId: req.userId!,
        parentTimelineId: primeTimeline.id,
        name: 'Timeline Beta',
        colorCode: '#B537F2',
        probabilityScore: timelineBeta.probability,
        metadata: timelineBeta,
      },
    });

    // Create posts
    await Promise.all([
      prisma.post.createMany({
        data: timelineAlpha.posts.map((p: any) => ({
          timelineId: alpha.id,
          userId: req.userId!,
          content: p.content,
          createdAt: new Date(p.date || new Date()),
        })),
      }),
      prisma.post.createMany({
        data: timelineBeta.posts.map((p: any) => ({
          timelineId: beta.id,
          userId: req.userId!,
          content: p.content,
          createdAt: new Date(p.date || new Date()),
        })),
      }),
    ]);

    res.json({
      timelineAlpha: alpha,
      timelineBeta: beta,
      simulatedPosts: [...timelineAlpha.posts, ...timelineBeta.posts],
    });
  } catch (error: any) {
    console.error('Onboarding split error:', error);
    res.status(500).json({ error: 'Failed to create onboarding split' });
  }
});

// Helper functions
function generateTimelineColor(): string {
  const colors = ['#00F5FF', '#B537F2', '#FF2E97', '#39FF14', '#FFD700', '#FF6B6B'];
  return colors[Math.floor(Math.random() * colors.length)];
}

async function generateMergePreview(timelines: any[]): Promise<any> {
  // This would call AI to generate merged content
  // For now, return a simple merge
  return {
    posts: timelines.flatMap(t => t.posts).slice(0, 10),
    events: [],
    friendReactions: [],
  };
}

export default router;
