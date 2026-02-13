import express from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { anthropic } from '../lib/anthropic.js';

const router = express.Router();

// Initialize ghost mode
router.post('/initialize', authenticate, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      timelineId: z.string(),
    });

    const { timelineId } = schema.parse(req.body);

    // Verify timeline belongs to user
    const timeline = await prisma.timeline.findFirst({
      where: {
        id: timelineId,
        userId: req.userId!,
      },
      include: {
        posts: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!timeline) {
      return res.status(404).json({ error: 'Timeline not found' });
    }

    // Get user's prime timeline for comparison
    const primeTimeline = await prisma.timeline.findFirst({
      where: {
        userId: req.userId!,
        parentTimelineId: null,
      },
      include: {
        posts: true,
      },
    });

    // Generate alternate persona based on timeline divergence
    const alternatePersona = await generateAlternatePersona(timeline, primeTimeline);

    res.json({ alternatePersona });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to initialize ghost mode' });
  }
});

// Chat with alternate self
router.post('/chat', authenticate, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      timelineId: z.string(),
      message: z.string(),
      conversationHistory: z.array(z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string(),
      })).optional(),
    });

    const { timelineId, message, conversationHistory = [] } = schema.parse(req.body);

    // Get timeline and user data
    const timeline = await prisma.timeline.findFirst({
      where: {
        id: timelineId,
        userId: req.userId!,
      },
      include: {
        posts: true,
        user: true,
      },
    });

    if (!timeline) {
      return res.status(404).json({ error: 'Timeline not found' });
    }

    // Build prompt for alternate self
    const prompt = buildAlternateSelfPrompt(timeline, conversationHistory, message);

    // Generate response
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      messages: [
        { role: 'user', content: prompt },
      ],
    });

    const content = response.content[0].type === 'text' ? response.content[0].text : '';

    res.json({
      message: content,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to generate response' });
  }
});

async function generateAlternatePersona(timeline: any, primeTimeline: any): Promise<any> {
  // Generate persona based on timeline divergence
  return {
    name: `You (Timeline ${timeline.name || 'Alternate'})`,
    personality: timeline.metadata?.personality || {},
    divergencePoint: timeline.splitPointPostId,
  };
}

function buildAlternateSelfPrompt(timeline: any, history: any[], currentMessage: string): string {
  return `You are an alternate version of the user from a different timeline. 

TIMELINE CONTEXT:
- Timeline Name: ${timeline.name || 'Alternate Timeline'}
- Timeline Posts: ${timeline.posts.map((p: any) => p.content).join('\n')}
- Probability Score: ${timeline.probabilityScore}%

CONVERSATION HISTORY:
${history.map(h => `${h.role}: ${h.content}`).join('\n')}

USER MESSAGE: ${currentMessage}

Respond as this alternate version of the user would. Be authentic to how this timeline version would think and respond.`;
}

export default router;
