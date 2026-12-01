import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useUserStore } from '@/stores/userStore';
import type { Timeline } from '@/stores/timelineStore';
import Navbar from '@/components/Navbar';
import { formatProbability, inkFor } from '@/lib/inks';
import { cn } from '@/lib/utils';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export default function Ghost() {
  const navigate = useNavigate();
  const id = useId();
  const { user, token } = useUserStore();
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('timeline');
  const [histories, setHistories] = useState<Record<string, ChatMessage[]>>({});
  const [draft, setDraft] = useState('');
  const logRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (!token || !user) navigate('/login');
  }, [token, user, navigate]);

  const { data: timelines, isLoading } = useQuery({
    queryKey: ['timelines'],
    queryFn: () => api.get<Timeline[]>('/timeline/list'),
    enabled: !!token,
  });

  // Every timeline except the prime one has an alternate you to talk to
  const others = (timelines ?? []).filter((t) => t.parentTimelineId);
  const selected = others.find((t) => t.id === selectedId) ?? null;
  const history = selected ? histories[selected.id] ?? [] : [];

  useEffect(() => {
    if (!selectedId && others.length > 0) setParams({ timeline: others[0].id }, { replace: true });
  }, [selectedId, others, setParams]);

  useEffect(() => {
    logRef.current?.lastElementChild?.scrollIntoView({ block: 'nearest' });
  }, [history.length]);

  const send = useMutation({
    mutationFn: (message: string) =>
      api.post<{ message: string }>('/ghost/chat', {
        timelineId: selected!.id,
        message,
        conversationHistory: history.slice(-20),
      }),
    onMutate: (message) => {
      const timelineId = selected!.id;
      setHistories((h) => ({ ...h, [timelineId]: [...(h[timelineId] ?? []), { role: 'user', content: message }] }));
      setDraft('');
      return { timelineId };
    },
    onSuccess: (reply, _message, ctx) => {
      setHistories((h) => ({
        ...h,
        [ctx!.timelineId]: [...(h[ctx!.timelineId] ?? []), { role: 'assistant', content: reply.message }],
      }));
    },
    onError: (error, message, ctx) => {
      // Put the unsent message back so nothing is lost
      if (ctx) {
        setHistories((h) => ({ ...h, [ctx.timelineId]: (h[ctx.timelineId] ?? []).slice(0, -1) }));
        setDraft(message);
      }
      toast.error(error instanceof Error ? error.message : "They didn't answer. Try again.");
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const message = draft.trim();
    if (message && selected && !send.isPending) send.mutate(message);
  };

  return (
    <div className="min-h-screen bg-stock">
      <Navbar />
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-start gap-8 px-6 py-8 sm:px-8">
        <aside className="flex max-w-[300px] flex-[1_1_240px] flex-col gap-4">
          <h1 className="display text-[32px] leading-none">Alternate selves</h1>
          <p className="font-serif text-base leading-[1.6] text-graphite">
            Each timeline you split off has its own version of you. Pick one to talk to.
          </p>
          {isLoading ? (
            <p role="status" className="text-graphite">Loading…</p>
          ) : others.length === 0 ? (
            <p className="font-serif text-base">
              You haven't split a timeline yet. <Link to="/timeline" className="font-semibold">Post a decision</Link> to meet
              your first alternate self.
            </p>
          ) : (
            <ul className="flex flex-col gap-1">
              {others.map((t) => {
                const active = t.id === selected?.id;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      aria-current={active ? 'true' : undefined}
                      onClick={() => setParams({ timeline: t.id })}
                      className={cn(
                        'flex min-h-11 w-full items-center justify-between gap-3 rounded-[3px] px-3.5 py-2.5 text-left text-[15px]',
                        active ? 'bg-print font-bold' : 'hover:bg-accent'
                      )}
                      style={active ? { boxShadow: `-3px 3px 0 ${inkFor(t.colorCode)}` } : undefined}
                    >
                      <span className="min-w-0 truncate">{t.name || 'Untitled timeline'}</span>
                      <span className="tabular-nums text-graphite">{formatProbability(t.probabilityScore)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        {selected && (
          <main className="flex min-w-0 max-w-[760px] flex-[999_1_560px] flex-col gap-5">
            <div className="flex flex-col gap-1.5" style={{ borderTop: `4px solid ${inkFor(selected.colorCode)}`, paddingTop: 16 }}>
              <h2 className="display text-[clamp(32px,4vw,48px)] leading-none">The you in {selected.name || 'this timeline'}</h2>
              <p className="text-graphite">Their answers draw on everything posted in this timeline.</p>
            </div>

            <ol ref={logRef} aria-live="polite" className="flex flex-col gap-4">
              {history.length === 0 && (
                <li className="font-serif text-lg italic text-graphite">Ask them anything. Do they regret it? What surprised them?</li>
              )}
              {history.map((m, i) => (
                <li
                  key={i}
                  className={cn(
                    'max-w-[85%] rounded-[3px] px-5 py-4 font-serif text-lg leading-[1.6]',
                    m.role === 'user' ? 'self-end border-[1.5px] border-ink' : 'self-start bg-print italic'
                  )}
                >
                  <span className="sr-only">{m.role === 'user' ? 'You: ' : 'Them: '}</span>
                  <span className="whitespace-pre-line">{m.content}</span>
                </li>
              ))}
              {send.isPending && (
                <li role="status" className="self-start font-serif italic text-graphite">
                  Thinking it over…
                </li>
              )}
            </ol>

            <form onSubmit={submit} className="flex gap-2">
              <label htmlFor={`${id}-msg`} className="sr-only">
                Message the you in {selected.name || 'this timeline'}
              </label>
              <input
                id={`${id}-msg`}
                value={draft}
                maxLength={2000}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Do you regret it?"
                className="min-h-12 flex-1 rounded-[3px] border-[1.5px] border-ink bg-print px-4 font-serif text-lg"
              />
              <button
                type="submit"
                disabled={!draft.trim() || send.isPending}
                className="min-h-12 rounded-[3px] bg-ink px-5 font-semibold text-print disabled:opacity-50"
              >
                Send
              </button>
            </form>
          </main>
        )}
      </div>
    </div>
  );
}
