import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useUserStore } from '@/stores/userStore';
import type { Timeline } from '@/stores/timelineStore';
import Navbar from '@/components/Navbar';
import { inkFor } from '@/lib/inks';

interface Paradox {
  id: string;
  type: string;
  severity: 'minor' | 'major' | 'critical';
  description: string;
  timelineIds: string[];
  resolutionOptions: string[] | null;
  createdAt: string;
}

const isMerge = (option: string) => /merge/i.test(option);
const isArchive = (option: string) => /archive/i.test(option);

export default function Paradoxes() {
  const navigate = useNavigate();
  const { user, token } = useUserStore();

  useEffect(() => {
    if (!token || !user) navigate('/login');
  }, [token, user, navigate]);

  const { data: paradoxes, isLoading, isError, refetch } = useQuery({
    queryKey: ['paradoxes'],
    queryFn: () => api.get<Paradox[]>('/paradox/list'),
    enabled: !!token,
  });

  const { data: timelines } = useQuery({
    queryKey: ['timelines'],
    queryFn: () => api.get<Timeline[]>('/timeline/list'),
    enabled: !!token,
  });

  return (
    <div className="min-h-screen bg-stock">
      <Navbar />
      <main className="mx-auto flex max-w-[860px] flex-col gap-8 px-6 py-10 sm:px-8">
        <div className="flex flex-col gap-3">
          <h1 className="display text-[clamp(40px,5vw,64px)] leading-none">Paradoxes</h1>
          <p className="max-w-[620px] font-serif text-lg leading-[1.6] text-graphite">
            When two timelines can't both be true of you, Parallax flags it here. Choose how to settle each one.
          </p>
        </div>

        {isLoading ? (
          <p role="status" className="font-serif text-lg text-graphite">Loading paradoxes…</p>
        ) : isError ? (
          <div className="flex flex-col items-start gap-3">
            <p className="font-serif text-lg">Paradoxes didn't load.</p>
            <button type="button" onClick={() => refetch()} className="min-h-11 rounded-[3px] border-[1.5px] border-ink px-5 font-semibold">
              Try again
            </button>
          </div>
        ) : !paradoxes || paradoxes.length === 0 ? (
          <p className="font-serif text-lg">
            No open paradoxes. Your timelines agree with each other. <Link to="/timeline" className="font-semibold">Back to your timelines</Link>
          </p>
        ) : (
          paradoxes.map((p) => <ParadoxCard key={p.id} paradox={p} timelines={timelines ?? []} />)
        )}
      </main>
    </div>
  );
}

function ParadoxCard({ paradox, timelines }: { paradox: Paradox; timelines: Timeline[] }) {
  const queryClient = useQueryClient();
  const options = paradox.resolutionOptions ?? [];
  const [choice, setChoice] = useState<string>(options[0] ?? '');
  const involved = paradox.timelineIds
    .map((id) => timelines.find((t) => t.id === id))
    .filter((t): t is Timeline => Boolean(t));
  // Merging needs both timelines to still be live (merged ones are archived)
  const canMerge = involved.length === paradox.timelineIds.length && involved.length >= 2;
  const [archiveId, setArchiveId] = useState<string>('');

  const resolve = useMutation({
    mutationFn: async () => {
      let resolution = choice;
      if (isMerge(choice)) {
        await api.post('/timeline/merge-commit', {
          timelineIds: paradox.timelineIds,
          mergedName: involved.map((t) => t.name || 'Untitled').join(' + ').slice(0, 100),
        });
      } else if (isArchive(choice)) {
        await api.post(`/timeline/${archiveId}/archive`);
        const archived = involved.find((t) => t.id === archiveId);
        resolution = `${choice}: ${archived?.name || 'Untitled timeline'}`;
      }
      return api.post('/paradox/resolve', { paradoxId: paradox.id, resolution });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['paradoxes'] });
      if (isMerge(choice) || isArchive(choice)) queryClient.invalidateQueries({ queryKey: ['timelines'] });
      toast.success(isMerge(choice) ? 'Timelines merged' : isArchive(choice) ? 'Timeline archived' : 'Paradox resolved');
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Couldn't resolve it. Try again."),
  });

  const mergeBlocked = isMerge(choice) && !canMerge;
  const archiveIncomplete = isArchive(choice) && !archiveId;

  return (
    <article className="flex flex-col gap-5 rounded-[3px] border-[1.5px] border-ink bg-print p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-xl font-bold capitalize">{paradox.type} paradox</h2>
        <span className="text-sm font-semibold capitalize text-graphite">{paradox.severity}</span>
      </div>
      <p className="font-serif text-lg leading-[1.6]">{paradox.description}</p>

      {involved.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Timelines involved">
          {involved.map((t) => (
            <li key={t.id} className="rounded-[3px] border-2 px-3 py-1.5 text-sm font-semibold" style={{ borderColor: inkFor(t.colorCode) }}>
              {t.name || 'Untitled timeline'}
            </li>
          ))}
        </ul>
      )}

      {options.length > 0 && (
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-2 text-sm font-semibold">How should it be settled?</legend>
          {options.map((option) => (
            <label key={option} className="flex min-h-11 items-center gap-3 rounded-[3px] px-2 text-[15px] hover:bg-accent">
              <input
                type="radio"
                name={`resolution-${paradox.id}`}
                value={option}
                checked={choice === option}
                onChange={() => setChoice(option)}
                className="h-5 w-5 accent-[hsl(var(--ink))]"
              />
              {option}
            </label>
          ))}
        </fieldset>
      )}

      {isArchive(choice) && involved.length > 0 && (
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-2 text-sm font-semibold">Which timeline should be archived?</legend>
          {involved.map((t) => (
            <label key={t.id} className="flex min-h-11 items-center gap-3 rounded-[3px] px-2 text-[15px] hover:bg-accent">
              <input
                type="radio"
                name={`archive-${paradox.id}`}
                value={t.id}
                checked={archiveId === t.id}
                onChange={() => setArchiveId(t.id)}
                className="h-5 w-5 accent-[hsl(var(--ink))]"
              />
              {t.name || 'Untitled timeline'}
            </label>
          ))}
          <p className="text-sm text-graphite">Its branches are archived with it. You can restore them from the Timelines page.</p>
        </fieldset>
      )}

      {mergeBlocked && (
        <p className="text-sm text-destructive">One of these timelines was already merged or archived, so they can't be merged again.</p>
      )}

      <button
        type="button"
        disabled={!choice || resolve.isPending || mergeBlocked || archiveIncomplete}
        onClick={() => resolve.mutate()}
        className="min-h-12 self-start rounded-[3px] bg-ink px-5 font-semibold text-print disabled:opacity-50"
      >
        {resolve.isPending ? 'Resolving…' : isMerge(choice) ? 'Merge and resolve' : isArchive(choice) ? 'Archive and resolve' : 'Resolve'}
      </button>
    </article>
  );
}
