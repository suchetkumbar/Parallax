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
    where: { userId, isArchived: false },
    include: {
      posts: {
        take: 10,
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  // Skip conflicts already recorded and still unresolved, so re-running after
  // every split doesn't pile up duplicates
  const open = await prisma.paradox.findMany({
    where: { userId, isResolved: false },
    select: { type: true, timelineIds: true },
  });
  const pairKey = (type: string, ids: string[]) => `${type}:${[...ids].sort().join('|')}`;
  const known = new Set(open.map(p => pairKey(p.type, p.timelineIds)));

  const paradoxes: Paradox[] = [];

  // Check each unordered pair once
  for (let i = 0; i < timelines.length; i++) {
    for (let j = i + 1; j < timelines.length; j++) {
      const tl1 = timelines[i];
      const tl2 = timelines[j];
      const conflict = checkRelationshipConflict(tl1, tl2) ?? checkRelationshipConflict(tl2, tl1);
      if (conflict && !known.has(pairKey('relationship', [tl1.id, tl2.id]))) {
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
