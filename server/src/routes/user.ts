import express from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = express.Router();

// Get user profile
router.get('/profile', authenticate, async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId! },
      select: {
        id: true,
        email: true,
        username: true,
        avatar: true,
        personalityProfile: true,
        onboardingComplete: true,
        explorerScore: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Update user profile
router.patch('/profile', authenticate, async (req: AuthRequest, res) => {
  try {
    const updateSchema = z.object({
      username: z.string().optional(),
      avatar: z.string().url().optional(),
    });

    const data = updateSchema.parse(req.body);

    const user = await prisma.user.update({
      where: { id: req.userId! },
      data,
      select: {
        id: true,
        email: true,
        username: true,
        avatar: true,
      },
    });

    res.json(user);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Update preferences
router.patch('/preferences', authenticate, async (req: AuthRequest, res) => {
  try {
    // For now, we'll store preferences in a JSON field
    // In production, you might want a separate Preferences model
    const preferencesSchema = z.object({
      defaultViewMode: z.enum(['subway', 'constellation', 'tree']).optional(),
      autoSplitDecisions: z.boolean().optional(),
      notificationSettings: z.object({
        paradoxAlerts: z.boolean().optional(),
        timelineMilestones: z.boolean().optional(),
        friendActivity: z.boolean().optional(),
      }).optional(),
      privacySettings: z.object({
        showTimelinesPublicly: z.boolean().optional(),
        allowGhostMode: z.boolean().optional(),
      }).optional(),
      visualSettings: z.object({
        particleDensity: z.enum(['low', 'medium', 'high']).optional(),
        glowIntensity: z.number().min(0).max(100).optional(),
        reducedMotion: z.boolean().optional(),
      }).optional(),
    });

    const preferences = preferencesSchema.parse(req.body);

    // Store in user metadata or create a separate preferences table
    // For now, we'll just return success
    res.json({ message: 'Preferences updated', preferences });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to update preferences' });
  }
});

// Complete onboarding
router.patch('/onboarding', authenticate, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      chosenTimelineId: z.string(),
    });

    const { chosenTimelineId } = schema.parse(req.body);

    // Verify timeline belongs to user
    const timeline = await prisma.timeline.findFirst({
      where: {
        id: chosenTimelineId,
        userId: req.userId!,
      },
    });

    if (!timeline) {
      return res.status(404).json({ error: 'Timeline not found' });
    }

    // Update user
    const user = await prisma.user.update({
      where: { id: req.userId! },
      data: { onboardingComplete: true },
    });

    res.json({ message: 'Onboarding completed', user });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to complete onboarding' });
  }
});

export default router;
