import express from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { simulateTimeline } from '../services/ai.js';

const router = express.Router();

// Simulate timeline
router.post('/simulate-timeline', authenticate, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      originalPost: z.string(),
      decision: z.string(),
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
    res.status(500).json({ error: 'Failed to simulate timeline' });
  }
});

// Predict future
router.post('/predict-future', authenticate, async (req: AuthRequest, res) => {
  try {
    // Similar to simulate-timeline but for future predictions
    res.json({ message: 'Future prediction endpoint' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to predict future' });
  }
});

export default router;
