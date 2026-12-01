import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useUserStore } from '@/stores/userStore';
import type { Timeline } from '@/stores/timelineStore';
import Navbar from '@/components/Navbar';
import { formatProbability, inkFor } from '@/lib/inks';
import { cn } from '@/lib/utils';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export default function Ghost() {
  const navigate = useNavigate();
  const id = useId();
  const { user, token } = useUserStore();
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('timeline');
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState<string | null>(null);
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

  const { data: history = [], isLoading: historyLoading } = useQuery({
    queryKey: ['ghost', selected?.id],
    queryFn: () => api.get<ChatMessage[]>(`/ghost/history?timelineId=${encodeURIComponent(selected!.id)}`),
    enabled: !!token && !!selected,
  });

  useEffect(() => {
    if (!selectedId && others.length > 0) setParams({ timeline: others[0].id }, { replace: true });
  }, [selectedId, others, setParams]);

  useEffect(() => {
    logRef.current?.lastElementChild?.scrollIntoView({ block: 'nearest' });
  }, [history.length, pending]);

  const send = useMutation({
    mutationFn: (message: string) =>
      api.post<{ message: string }>('/ghost/chat', { timelineId: selected!.id, message }),
    onMutate: (message) => {
      setPending(message);
      setDraft('');
      return { timelineId: selected!.id };
    },
    onSuccess: (_reply, _message, ctx) => {
      // The server saved both turns; reload the conversation
      return queryClient.invalidateQueries({ queryKey: ['ghost', ctx!.timelineId] });
    },
    onError: (error, message) => {
      // Put the unsent message back so nothing is lost
      setDraft(message);
      toast.error(error instanceof Error ? error.message : "They didn't answer. Try again.");
    },
    onSettled: () => setPending(null),
  });

  const clear = useMutation({
    mutationFn: () => api.delete(`/ghost/history?timelineId=${encodeURIComponent(selected!.id)}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ghost', selected?.id] }),
    onError: () => toast.error("Couldn't clear the conversation. Try again."),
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-graphite">Their answers draw on everything posted in this timeline.</p>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => clear.mutate()}
                    disabled={clear.isPending || send.isPending}
                    className="min-h-11 rounded-[3px] px-3 text-sm font-semibold hover:bg-accent disabled:opacity-50"
                  >
                    Start over
                  </button>
                )}
              </div>
            </div>

            <ol ref={logRef} aria-live="polite" className="flex flex-col gap-4">
              {historyLoading && (
                <li role="status" className="font-serif text-lg italic text-graphite">Loading the conversation…</li>
              )}
              {!historyLoading && history.length === 0 && !pending && (
                <li className="font-serif text-lg italic text-graphite">Ask them anything. Do they regret it? What surprised them?</li>
              )}
              {history.map((m) => (
                <li
                  key={m.id}
                  className={cn(
                    'max-w-[85%] rounded-[3px] px-5 py-4 font-serif text-lg leading-[1.6]',
                    m.role === 'user' ? 'self-end border-[1.5px] border-ink' : 'self-start bg-print italic'
                  )}
                >
                  <span className="sr-only">{m.role === 'user' ? 'You: ' : 'Them: '}</span>
                  <span className="whitespace-pre-line">{m.content}</span>
                </li>
              ))}
              {pending && (
                <>
                  <li className="max-w-[85%] self-end rounded-[3px] border-[1.5px] border-ink px-5 py-4 font-serif text-lg leading-[1.6] opacity-70">
                    <span className="sr-only">You: </span>
                    <span className="whitespace-pre-line">{pending}</span>
                  </li>
                  <li role="status" className="self-start font-serif italic text-graphite">
                    Thinking it over…
                  </li>
                </>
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
