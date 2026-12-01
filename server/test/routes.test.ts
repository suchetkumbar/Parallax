import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { bearer, buildApp } from './helpers';

const prisma = vi.hoisted(() => ({
  post: { findFirst: vi.fn(), create: vi.fn(), createMany: vi.fn() },
  reaction: { findUnique: vi.fn(), create: vi.fn(), delete: vi.fn() },
  comment: { create: vi.fn() },
  timeline: { findFirst: vi.fn(), findMany: vi.fn(), updateMany: vi.fn(), create: vi.fn() },
  timelineEdge: { create: vi.fn() },
  $transaction: vi.fn(),
}));
const simulateTimeline = vi.hoisted(() => vi.fn());

vi.mock('../src/lib/prisma.js', () => ({ prisma }));
// Routes import io from index.ts, which would start the real server
vi.mock('../src/index.js', () => ({ io: { to: () => ({ emit: vi.fn() }) } }));
vi.mock('../src/services/ai.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/services/ai.js')>()),
  simulateTimeline,
  simulateMerge: vi.fn(),
}));
vi.mock('../src/services/paradox.js', () => ({ detectParadoxes: vi.fn() }));

const { default: postRoutes } = await import('../src/routes/post.js');
const { default: timelineRoutes } = await import('../src/routes/timeline.js');

const posts = buildApp('/api/posts', postRoutes);
const timelines = buildApp('/api/timeline', timelineRoutes);

beforeEach(() => {
  vi.clearAllMocks();
});

describe('authentication', () => {
  it('rejects a request with no token', async () => {
    const res = await request(posts).get('/api/posts');
    expect(res.status).toBe(401);
  });

  it('rejects a token signed with another secret', async () => {
    const forged = jwt.sign({ userId: 'u1' }, 'some-other-secret');
    const res = await request(posts).get('/api/posts').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const expired = jwt.sign({ userId: 'u1' }, process.env.JWT_SECRET!, { expiresIn: -10 });
    const res = await request(posts).get('/api/posts').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
  });
});

describe('ownership checks', () => {
  it("won't react to a post the user doesn't own", async () => {
    prisma.post.findFirst.mockResolvedValue(null);

    const res = await request(posts).post('/api/posts/other-post/react').set('Authorization', bearer('u1')).send({ type: 'like' });

    expect(res.status).toBe(404);
    expect(prisma.post.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'other-post', userId: 'u1' } }));
    expect(prisma.reaction.create).not.toHaveBeenCalled();
  });

  it("won't comment on a post the user doesn't own", async () => {
    prisma.post.findFirst.mockResolvedValue(null);

    const res = await request(posts).post('/api/posts/other-post/comment').set('Authorization', bearer('u1')).send({ content: 'hi' });

    expect(res.status).toBe(404);
    expect(prisma.comment.create).not.toHaveBeenCalled();
  });

  it("won't create a timeline under another user's parent", async () => {
    prisma.timeline.findFirst.mockResolvedValue(null);

    const res = await request(timelines)
      .post('/api/timeline/create')
      .set('Authorization', bearer('u1'))
      .send({ name: 'Sneaky', parentTimelineId: 'someone-elses' });

    expect(res.status).toBe(404);
    expect(prisma.timeline.create).not.toHaveBeenCalled();
  });

  it('rejects posts that are too long', async () => {
    const res = await request(posts)
      .post('/api/posts/create')
      .set('Authorization', bearer('u1'))
      .send({ timelineId: 't1', content: 'x'.repeat(5001) });

    expect(res.status).toBe(400);
  });
});

describe('splitting', () => {
  const decisionPost = {
    id: 'p1',
    timelineId: 't1',
    content: 'Move to Lisbon?',
    createdAt: new Date('2026-03-01'),
    user: { personalityProfile: {}, posts: [] },
  };

  it('refuses to split the same decision twice, without calling the AI', async () => {
    prisma.post.findFirst.mockResolvedValue(decisionPost);
    prisma.timeline.findFirst.mockResolvedValue({ id: 'existing-branch' });

    const res = await request(timelines)
      .post('/api/timeline/split')
      .set('Authorization', bearer('u1'))
      .send({ postId: 'p1', selectedOptions: ['Go', 'Stay'] });

    expect(res.status).toBe(409);
    expect(simulateTimeline).not.toHaveBeenCalled();
  });

  it('turns an AI failure into a 502 and writes nothing', async () => {
    const { AiError } = await import('../src/services/ai.js');
    prisma.post.findFirst.mockResolvedValue(decisionPost);
    prisma.timeline.findFirst.mockResolvedValue(null);
    simulateTimeline.mockRejectedValue(new AiError("The simulation couldn't be generated. Try again in a moment."));

    const res = await request(timelines)
      .post('/api/timeline/split')
      .set('Authorization', bearer('u1'))
      .send({ postId: 'p1', selectedOptions: ['Go', 'Stay'] });

    expect(res.status).toBe(502);
    expect(res.body.error).toMatch(/couldn't be generated/);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

describe('archiving', () => {
  it("won't archive the prime timeline", async () => {
    prisma.timeline.findFirst
      .mockResolvedValueOnce({ id: 'prime' }) // the timeline being archived
      .mockResolvedValueOnce({ id: 'prime' }); // findPrimeTimeline

    const res = await request(timelines).post('/api/timeline/prime/archive').set('Authorization', bearer('u1'));

    expect(res.status).toBe(400);
    expect(prisma.timeline.updateMany).not.toHaveBeenCalled();
  });

  it('archives a timeline together with every branch below it', async () => {
    prisma.timeline.findFirst.mockResolvedValueOnce({ id: 'b' }).mockResolvedValueOnce({ id: 'prime' });
    prisma.timeline.findMany.mockResolvedValue([
      { id: 'prime', parentTimelineId: null },
      { id: 'b', parentTimelineId: 'prime' },
      { id: 'b1', parentTimelineId: 'b' },
      { id: 'b1a', parentTimelineId: 'b1' },
      { id: 'c', parentTimelineId: 'prime' },
    ]);
    prisma.timeline.updateMany.mockResolvedValue({ count: 3 });

    const res = await request(timelines).post('/api/timeline/b/archive').set('Authorization', bearer('u1'));

    expect(res.status).toBe(200);
    expect(res.body.archived.sort()).toEqual(['b', 'b1', 'b1a']);
    expect(prisma.timeline.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['b', 'b1', 'b1a'] }, userId: 'u1' },
      data: { isArchived: true },
    });
  });
});
