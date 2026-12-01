import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useTimelineStore, type Timeline, type ViewMode } from '@/stores/timelineStore';
import { useUserStore } from '@/stores/userStore';
import SubwayTimeline from '@/components/SubwayTimeline';
import Navbar from '@/components/Navbar';
import Plates from '@/components/Plates';
import PostCard from '@/components/PostCard';
import { divergenceOffset, formatProbability, inkFor } from '@/lib/inks';
import { cn } from '@/lib/utils';

const VIEW_MODES: { mode: ViewMode; label: string }[] = [
  { mode: 'subway', label: 'Map' },
  { mode: 'constellation', label: 'Constellation' },
  { mode: 'tree', label: 'Tree' },
];

interface RailItem {
  timeline: Timeline;
  depth: number;
}

/** Order timelines parent-first so the rail reads as a branching tree. */
function toRail(timelines: Timeline[]): RailItem[] {
  const ids = new Set(timelines.map((t) => t.id));
  const children = new Map<string | null, Timeline[]>();
  for (const t of timelines) {
    const parent = t.parentTimelineId && ids.has(t.parentTimelineId) ? t.parentTimelineId : null;
    children.set(parent, [...(children.get(parent) ?? []), t]);
  }
  const byAge = (a: Timeline, b: Timeline) => a.createdAt.localeCompare(b.createdAt);
  const out: RailItem[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const t of (children.get(parent) ?? []).sort(byAge)) {
      out.push({ timeline: t, depth });
      walk(t.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

export default function TimelinePage() {
  const navigate = useNavigate();
  const { user, token } = useUserStore();
  const { timelines, activeTimelineId, viewMode, setTimelines, setActiveTimeline, setViewMode } = useTimelineStore();

  useEffect(() => {
    if (!token || !user) navigate('/login');
  }, [token, user, navigate]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['timelines'],
    queryFn: () => api.get<Timeline[]>('/timeline/list'),
    enabled: !!token,
  });

  useEffect(() => {
    if (!data) return;
    setTimelines(data);
    if (data.length > 0 && !data.some((t) => t.id === activeTimelineId)) {
      setActiveTimeline(data[0].id);
    }
  }, [data, activeTimelineId, setTimelines, setActiveTimeline]);

  const rail = useMemo(() => toRail(timelines), [timelines]);
  const active = timelines.find((t) => t.id === activeTimelineId) ?? null;
  const parent = active?.parentTimelineId ? timelines.find((t) => t.id === active.parentTimelineId) : null;

  return (
    <div className="min-h-screen bg-stock">
      <Navbar />

      {isLoading ? (
        <p className="mx-auto max-w-[1360px] px-8 py-16 font-serif text-xl text-graphite" role="status">
          Loading your timelines…
        </p>
      ) : isError ? (
        <div className="mx-auto flex max-w-[1360px] flex-col items-start gap-4 px-8 py-16">
          <p className="font-serif text-xl">Your timelines didn't load. Check that the server is running, then try again.</p>
          <button type="button" onClick={() => refetch()} className="min-h-11 rounded-[3px] border-[1.5px] border-ink px-5 font-semibold">
            Try again
          </button>
        </div>
      ) : timelines.length === 0 ? (
        <div className="mx-auto flex max-w-[1360px] flex-col items-start gap-5 px-8 py-16">
          <h1 className="display text-5xl">No timelines yet</h1>
          <p className="max-w-[560px] font-serif text-xl text-graphite">Make your first choice and Parallax will split your prime timeline in two.</p>
          <Link to="/onboarding" className="edge-plates inline-flex min-h-14 items-center rounded-[3px] bg-ink px-7 font-semibold text-print no-underline">
            Make your first decision
          </Link>
        </div>
      ) : (
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-start gap-8 px-6 py-8 sm:px-8">
          <aside className="flex max-w-[300px] flex-[1_1_240px] flex-col gap-4">
            <h2 className="text-[15px] font-bold text-graphite">Your timelines</h2>
            <ol className="flex flex-col gap-1">
              {rail.map(({ timeline, depth }) => {
                const isActive = timeline.id === activeTimelineId;
                return (
                  <li
                    key={timeline.id}
                    style={depth > 0 ? { marginLeft: depth * 18, borderLeftColor: inkFor(timeline.colorCode) } : undefined}
                    className={cn(depth > 0 && 'border-l-2 pl-2.5')}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveTimeline(timeline.id)}
                      aria-current={isActive ? 'true' : undefined}
                      className={cn(
                        'flex min-h-11 w-full items-center justify-between gap-3 rounded-[3px] px-3.5 py-2.5 text-left text-[15px]',
                        isActive ? 'bg-print font-bold' : 'hover:bg-accent'
                      )}
                      style={isActive ? { boxShadow: `-3px 3px 0 ${inkFor(timeline.colorCode)}` } : undefined}
                    >
                      <span className="min-w-0 truncate">{timeline.name || (depth === 0 ? 'Prime' : 'Untitled timeline')}</span>
                      <span className={cn('tabular-nums', !isActive && 'text-graphite')}>{formatProbability(timeline.probabilityScore)}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </aside>

          <main className="flex min-w-0 max-w-[760px] flex-[999_1_560px] flex-col gap-6">
            {active && (
              <div className="flex flex-col gap-2">
                <Plates
                  as="h1"
                  text={active.name || 'Prime'}
                  offset={divergenceOffset(active.probabilityScore)}
                  className="display text-[clamp(40px,5vw,64px)] leading-none"
                />
                <p className="text-base text-graphite">
                  {formatProbability(active.probabilityScore)} likely.
                  {parent ? ` Split from ${parent.name || 'Prime'}.` : ' Your prime timeline.'}
                </p>
              </div>
            )}

            <div role="group" aria-label="View as" className="flex self-start overflow-hidden rounded-[3px] border-[1.5px] border-ink">
              {VIEW_MODES.map(({ mode, label }) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={viewMode === mode}
                  onClick={() => setViewMode(mode)}
                  className={cn('min-h-11 px-4 text-sm', viewMode === mode ? 'bg-ink font-semibold text-print' : 'hover:bg-accent')}
                >
                  {label}
                </button>
              ))}
            </div>

            {viewMode === 'subway' && <SubwayTimeline />}
            {viewMode !== 'subway' && (
              <p className="rounded-[3px] border-[1.5px] border-dashed border-rule px-6 py-10 font-serif text-lg text-graphite">
                The {viewMode} view isn't built yet. Use Map, or pick a timeline from the list.
              </p>
            )}

            <section aria-labelledby="posts-title" className="flex flex-col gap-4">
              <h2 id="posts-title" className="text-[15px] font-bold text-graphite">
                Latest posts
              </h2>
              {active?.posts && active.posts.length > 0 ? (
                active.posts.map((post, i) => (
                  <PostCard key={post.id} post={post} ink={inkFor(active.colorCode)} selected={i === 0} />
                ))
              ) : (
                <p className="font-serif text-lg text-graphite">Nothing posted on this timeline yet.</p>
              )}
            </section>
          </main>
        </div>
      )}
    </div>
  );
}
