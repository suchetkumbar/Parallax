import { prisma } from '../lib/prisma.js';
import { io } from '../index.js';

export interface Paradox {
  type: string;
  severity: 'minor' | 'major' | 'critical';
  description: string;
  timelineIds: string[];
}

export async function detectParadoxes(userId: string): Promise<void> {
  const timelines = await prisma.timeline.findMany({
    where: { userId },
    include: {
      posts: {
        take: 10,
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  const paradoxes: Paradox[] = [];

  // Check for relationship paradoxes
  for (const tl1 of timelines) {
    for (const tl2 of timelines) {
      if (tl1.id === tl2.id) continue;

      const conflict = checkRelationshipConflict(tl1, tl2);
      if (conflict) {
        paradoxes.push({
          type: 'relationship',
          severity: 'major',
          description: conflict.description,
          timelineIds: [tl1.id, tl2.id],
        });
      }
    }
  }

  // Check for location paradoxes
  // Check for career paradoxes
  // etc.

  if (paradoxes.length > 0) {
    // Save paradoxes to database
    await prisma.paradox.createMany({
      data: paradoxes.map(p => ({
        userId,
        type: p.type,
        severity: p.severity,
        description: p.description,
        timelineIds: p.timelineIds,
        resolutionOptions: generateResolutionOptions(p),
      })),
    });

    // Emit real-time alert
    io.to(`user:${userId}`).emit('paradox-detected', paradoxes[0]);
  }
}

function checkRelationshipConflict(tl1: any, tl2: any): { description: string } | null {
  // Simple check: if posts mention conflicting relationship statuses
  const tl1Posts = tl1.posts.map((p: any) => p.content.toLowerCase()).join(' ');
  const tl2Posts = tl2.posts.map((p: any) => p.content.toLowerCase()).join(' ');

  // Example: Check for married vs single
  if (tl1Posts.includes('married') && tl2Posts.includes('single')) {
    return {
      description: `Timeline conflict: In one timeline you're married, in another you're single.`,
    };
  }

  return null;
}

function generateResolutionOptions(paradox: Paradox): string[] {
  return [
    'Merge conflicting timelines',
    'Choose one timeline as primary',
    'Create explanation for the paradox',
    'Archive one timeline',
  ];
}
