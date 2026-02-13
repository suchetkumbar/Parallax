import express from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = express.Router();

// Get all paradoxes
router.get('/list', authenticate, async (req: AuthRequest, res) => {
  try {
    const paradoxes = await prisma.paradox.findMany({
      where: {
        userId: req.userId!,
        isResolved: false,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(paradoxes);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch paradoxes' });
  }
});

// Resolve paradox
router.post('/resolve', authenticate, async (req: AuthRequest, res) => {
  try {
    const { paradoxId, resolution } = req.body;

    const paradox = await prisma.paradox.findFirst({
      where: {
        id: paradoxId,
        userId: req.userId!,
      },
    });

    if (!paradox) {
      return res.status(404).json({ error: 'Paradox not found' });
    }

    const updated = await prisma.paradox.update({
      where: { id: paradoxId },
      data: {
        isResolved: true,
        resolvedAt: new Date(),
      },
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to resolve paradox' });
  }
});

export default router;
