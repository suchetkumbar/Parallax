import express from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = express.Router();

// Get timeline stats
router.get('/timeline-stats', authenticate, async (req: AuthRequest, res) => {
  try {
    const timelines = await prisma.timeline.findMany({
      where: { userId: req.userId! },
      include: {
        _count: {
          select: { posts: true, childTimelines: true },
        },
      },
    });

    const stats = {
      totalTimelines: timelines.length,
      totalPosts: timelines.reduce((sum, t) => sum + t._count.posts, 0),
      totalBranches: timelines.reduce((sum, t) => sum + t._count.childTimelines, 0),
      averageProbability: timelines.reduce((sum, t) => sum + t.probabilityScore, 0) / timelines.length || 0,
    };

    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Get explorer score
router.get('/explorer-score', authenticate, async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId! },
      select: { explorerScore: true },
    });

    res.json({ explorerScore: user?.explorerScore || 0 });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch explorer score' });
  }
});

export default router;
