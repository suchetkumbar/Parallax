import express from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { io } from '../index.js';

const router = express.Router();

// Get posts
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const timelineId = req.query.timeline_id as string;

    const where: any = {
      userId: req.userId!,
    };

    if (timelineId) {
      where.timelineId = timelineId;
    }

    const posts = await prisma.post.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        comments: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                avatar: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
        reactions: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
              },
            },
          },
        },
        timeline: {
          select: {
            id: true,
            name: true,
            colorCode: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(posts);
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

// Get single post
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const post = await prisma.post.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId!,
      },
      include: {
        user: true,
        comments: {
          include: { user: true },
        },
        reactions: {
          include: { user: true },
        },
        timeline: true,
      },
    });

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    res.json(post);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch post' });
  }
});

// Create post
router.post('/create', authenticate, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      timelineId: z.string(),
      content: z.string().trim().min(1).max(5000),
      isDecisionPoint: z.boolean().default(false),
      decisionOptions: z.array(z.string().trim().min(1).max(300)).min(2).max(6).optional(),
    });

    const data = schema.parse(req.body);

    // Verify timeline belongs to user
    const timeline = await prisma.timeline.findFirst({
      where: {
        id: data.timelineId,
        userId: req.userId!,
      },
    });

    if (!timeline) {
      return res.status(404).json({ error: 'Timeline not found' });
    }

    const post = await prisma.post.create({
      data: {
        timelineId: data.timelineId,
        userId: req.userId!,
        content: data.content,
        isDecisionPoint: data.isDecisionPoint,
        decisionOptions: data.decisionOptions ?? undefined,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
        timeline: {
          select: {
            id: true,
            name: true,
            colorCode: true,
          },
        },
      },
    });

    // Emit real-time event
    io.to(`timeline:${data.timelineId}`).emit('new-post', post);

    res.status(201).json(post);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create post' });
  }
});

// Update post
router.patch('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      content: z.string().trim().min(1).max(5000).optional(),
      isDecisionPoint: z.boolean().optional(),
      decisionOptions: z.array(z.string().trim().min(1).max(300)).min(2).max(6).optional(),
    });

    const data = schema.parse(req.body);

    const post = await prisma.post.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId!,
      },
    });

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const updated = await prisma.post.update({
      where: { id: req.params.id },
      data,
    });

    res.json(updated);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to update post' });
  }
});

// Delete post
router.delete('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const post = await prisma.post.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId!,
      },
    });

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    await prisma.post.delete({
      where: { id: req.params.id },
    });

    res.json({ message: 'Post deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete post' });
  }
});

// React to post
router.post('/:id/react', authenticate, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      type: z.enum(['like', 'fork', 'wow', 'love']),
    });

    const { type } = schema.parse(req.body);

    if (!(await findOwnPost(req.params.id, req.userId!))) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Check if reaction exists
    const existing = await prisma.reaction.findUnique({
      where: {
        postId_userId_type: {
          postId: req.params.id,
          userId: req.userId!,
          type,
        },
      },
    });

    if (existing) {
      // Remove reaction
      await prisma.reaction.delete({
        where: { id: existing.id },
      });
      res.json({ message: 'Reaction removed', reacted: false });
    } else {
      // Create reaction
      await prisma.reaction.create({
        data: {
          postId: req.params.id,
          userId: req.userId!,
          type,
        },
      });
      res.json({ message: 'Reaction added', reacted: true });
    }
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to react to post' });
  }
});

// Comment on post
router.post('/:id/comment', authenticate, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      content: z.string().trim().min(1).max(2000),
    });

    const { content } = schema.parse(req.body);

    if (!(await findOwnPost(req.params.id, req.userId!))) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const comment = await prisma.comment.create({
      data: {
        postId: req.params.id,
        userId: req.userId!,
        content,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
      },
    });

    res.status(201).json(comment);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create comment' });
  }
});

function findOwnPost(postId: string, userId: string) {
  return prisma.post.findFirst({
    where: { id: postId, userId },
    select: { id: true },
  });
}

export default router;
