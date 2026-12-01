import express from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { AiError, simulateTimeline } from '../services/ai.js';

const router = express.Router();

// Simulate timeline
router.post('/simulate-timeline', authenticate, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      originalPost: z.string().trim().min(1).max(5000),
      decision: z.string().trim().min(1).max(300),
      userContext: z.object({
        personality: z.any().optional(),
        recentPosts: z.array(z.string()).optional(),
        interests: z.array(z.string()).optional(),
        friends: z.array(z.string()).optional(),
      }),
    });

    const data = schema.parse(req.body);

    const simulation = await simulateTimeline({
      originalPost: data.originalPost,
      decision: data.decision,
      userContext: {
        personality: data.userContext.personality || {},
        recentPosts: data.userContext.recentPosts || [],
        interests: data.userContext.interests || [],
        friends: data.userContext.friends || [],
      },
    });

    res.json(simulation);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    if (error instanceof AiError) {
      return res.status(502).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to simulate timeline' });
  }
});

// Predict future: preview the next 30 days of an existing timeline (nothing is saved)
router.post('/predict-future', authenticate, async (req: AuthRequest, res) => {
  try {
    const { timelineId } = z.object({ timelineId: z.string() }).parse(req.body);

    const timeline = await prisma.timeline.findFirst({
      where: { id: timelineId, userId: req.userId! },
      include: {
        posts: { orderBy: { createdAt: 'desc' }, take: 10 },
        user: { select: { personalityProfile: true } },
      },
    });

    if (!timeline) {
      return res.status(404).json({ error: 'Timeline not found' });
    }

    const latest = timeline.posts[0];
    const startDate = new Date(Math.max(Date.now(), latest ? latest.createdAt.getTime() + 86_400_000 : 0));

    const prediction = await simulateTimeline({
      originalPost: latest?.content || `Life in ${timeline.name || 'this timeline'} so far.`,
      decision: 'Keep going along this timeline without any big new decision',
      userContext: {
        personality: timeline.user.personalityProfile || {},
        recentPosts: timeline.posts.map((p) => p.content),
        interests: [],
        friends: [],
      },
      startDate,
    });

    res.json(prediction);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    if (error instanceof AiError) {
      return res.status(502).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to predict future' });
  }
});

export default router;
