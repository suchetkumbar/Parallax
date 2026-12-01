import { beforeEach, describe, expect, it, vi } from 'vitest';

const prisma = vi.hoisted(() => ({
  timeline: { findMany: vi.fn() },
  paradox: { findMany: vi.fn(), createMany: vi.fn() },
}));
const emit = vi.hoisted(() => vi.fn());

vi.mock('../src/lib/prisma.js', () => ({ prisma }));
vi.mock('../src/index.js', () => ({ io: { to: () => ({ emit }) } }));

const { detectParadoxes } = await import('../src/services/paradox.js');

const timeline = (id: string, ...posts: string[]) => ({ id, posts: posts.map((content) => ({ content })) });

beforeEach(() => {
  vi.clearAllMocks();
});

describe('detectParadoxes', () => {
  it('records each conflicting pair once, not once per direction', async () => {
    prisma.timeline.findMany.mockResolvedValue([timeline('a', 'We got married!'), timeline('b', 'Happily single.')]);
    prisma.paradox.findMany.mockResolvedValue([]);

    await detectParadoxes('u1');

    const created = prisma.paradox.createMany.mock.calls[0][0].data;
    expect(created).toHaveLength(1);
    expect(created[0].timelineIds.sort()).toEqual(['a', 'b']);
    expect(emit).toHaveBeenCalledWith('paradox-detected', expect.anything());
  });

  it("doesn't duplicate a paradox that is already open", async () => {
    prisma.timeline.findMany.mockResolvedValue([timeline('a', 'We got married!'), timeline('b', 'Happily single.')]);
    prisma.paradox.findMany.mockResolvedValue([{ type: 'relationship', timelineIds: ['b', 'a'] }]);

    await detectParadoxes('u1');

    expect(prisma.paradox.createMany).not.toHaveBeenCalled();
  });

  it('only looks at timelines that are not archived', async () => {
    prisma.timeline.findMany.mockResolvedValue([]);
    prisma.paradox.findMany.mockResolvedValue([]);

    await detectParadoxes('u1');

    expect(prisma.timeline.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 'u1', isArchived: false } }));
  });
});
