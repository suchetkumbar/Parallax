import { beforeEach, describe, expect, it, vi } from 'vitest';

const create = vi.hoisted(() => vi.fn());
vi.mock('../src/lib/openai.js', () => ({
  openai: { chat: { completions: { create } } },
  SIMULATION_MODEL: 'test-model',
  CHAT_MODEL: 'test-model',
}));

const { simulateTimeline, AiError } = await import('../src/services/ai.js');

const reply = (content: string) => ({ choices: [{ message: { content } }] });
const params = {
  originalPost: 'Move to Lisbon?',
  decision: 'Go',
  userContext: { personality: {}, recentPosts: [], interests: [], friends: [] },
  startDate: new Date('2026-03-01T00:00:00Z'),
};

beforeEach(() => {
  create.mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('simulateTimeline', () => {
  it('asks for JSON output and keeps instructions in the system message', async () => {
    create.mockResolvedValue(reply(JSON.stringify({ probability: 40, posts: [{ date: '2026-03-02', content: 'Day one.' }] })));

    await simulateTimeline(params);

    const request = create.mock.calls[0][0];
    expect(request.response_format).toEqual({ type: 'json_object' });
    expect(request.messages[0].role).toBe('system');
    expect(request.messages[1].content).toContain('<decision_point>');
  });

  it('repairs fixable values: clamps probability and pulls stray dates into the 30-day window', async () => {
    create.mockResolvedValue(
      reply(
        JSON.stringify({
          probability: 140,
          posts: [
            { date: '1999-01-01', content: 'Way out of range' },
            { date: 'not a date', content: 'Unparseable' },
            { date: '2026-03-10', content: 'Fine' },
          ],
          events: 'not an array',
        })
      )
    );

    const sim = await simulateTimeline(params);

    expect(sim.probability).toBe(99);
    expect(sim.events).toEqual([]);
    for (const post of sim.posts) {
      expect(post.date >= '2026-03-01' && post.date <= '2026-03-31').toBe(true);
    }
    expect(sim.posts.map((p) => p.date)).toEqual([...sim.posts.map((p) => p.date)].sort());
  });

  it('retries once on invalid JSON, then succeeds', async () => {
    create
      .mockResolvedValueOnce(reply('Sure! Here is your timeline: {oops'))
      .mockResolvedValueOnce(reply(JSON.stringify({ probability: 30, posts: [{ date: '2026-03-05', content: 'Second try.' }] })));

    const sim = await simulateTimeline(params);

    expect(create).toHaveBeenCalledTimes(2);
    expect(sim.posts[0].content).toBe('Second try.');
  });

  it('throws an AiError instead of inventing a placeholder timeline', async () => {
    create.mockResolvedValue(reply(JSON.stringify({ probability: 50, posts: [] })));

    await expect(simulateTimeline(params)).rejects.toBeInstanceOf(AiError);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it('throws an AiError when the API itself fails', async () => {
    create.mockRejectedValue(new Error('401 Incorrect API key'));

    await expect(simulateTimeline(params)).rejects.toBeInstanceOf(AiError);
  });
});
