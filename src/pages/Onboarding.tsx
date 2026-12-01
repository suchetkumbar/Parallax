import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import { useUserStore } from '@/stores/userStore';
import { useTimelineStore } from '@/stores/timelineStore';
import { toast } from 'sonner';
import Plates from '@/components/Plates';
import { formatProbability } from '@/lib/inks';
import { cn } from '@/lib/utils';

type Choice = 'red_pill' | 'blue_pill';
type Step = 'intro' | 'choose' | 'splitting' | 'split';

interface SimulatedPost {
  date?: string;
  content: string;
}

interface OnboardingTimeline {
  id: string;
  name: string | null;
  probabilityScore: number;
  metadata?: { posts?: SimulatedPost[] } | null;
}

export default function Onboarding() {
  const navigate = useNavigate();
  const { user, setUser } = useUserStore();
  const setActiveTimeline = useTimelineStore((s) => s.setActiveTimeline);
  const [step, setStep] = useState<Step>('intro');
  const [choice, setChoice] = useState<Choice | null>(null);
  const [alpha, setAlpha] = useState<OnboardingTimeline | null>(null);
  const [beta, setBeta] = useState<OnboardingTimeline | null>(null);
  const [finishing, setFinishing] = useState(false);

  const handleChoice = async (picked: Choice) => {
    setChoice(picked);
    setStep('splitting');
    try {
      const response = await api.post<{ timelineAlpha: OnboardingTimeline; timelineBeta: OnboardingTimeline }>(
        '/timeline/onboarding-split',
        { decision: picked }
      );
      setAlpha(response.timelineAlpha);
      setBeta(response.timelineBeta);
      setStep('split');
    } catch (error) {
      toast.error((error instanceof Error && error.message) || 'The split failed. Try choosing again.');
      setStep('choose');
    }
  };

  const handleExplore = async (timelineId: string) => {
    setFinishing(true);
    try {
      await api.patch('/user/onboarding', { chosenTimelineId: timelineId });
      if (user) setUser({ ...user, onboardingComplete: true });
      setActiveTimeline(timelineId);
      navigate('/timeline');
    } catch (error) {
      toast.error((error instanceof Error && error.message) || 'Could not finish onboarding. Try again.');
      setFinishing(false);
    }
  };

  // Alpha is always the timeline you chose; panels stay in pill colour order: red left, cyan right.
  const redTimeline = choice === 'red_pill' ? alpha : beta;
  const cyanTimeline = choice === 'red_pill' ? beta : alpha;

  return (
    <div className="flex min-h-screen flex-col bg-stock">
      <header className="mx-auto flex w-full max-w-[1360px] items-center justify-between px-6 py-7 sm:px-12">
        <span className="display text-xl">Parallax</span>
        <span className="text-sm text-graphite">Step {step === 'intro' ? 1 : 2} of 2</span>
      </header>

      {step === 'intro' && (
        <main className="mx-auto flex w-full max-w-[900px] flex-1 flex-col justify-center gap-8 px-6 pb-24 sm:px-12">
          <Plates as="h1" text="Every choice splits you" offset={6} className="display text-[clamp(48px,8vw,100px)] leading-[0.92]" />
          <p className="max-w-[600px] font-serif text-[22px] leading-[1.5] text-graphite">
            Right now you have one timeline, your prime. Make one choice and Parallax will play out both outcomes, a
            month each.
          </p>
          <button
            type="button"
            onClick={() => setStep('choose')}
            className="edge-plates inline-flex min-h-14 items-center self-start rounded-[3px] bg-ink px-7 text-[17px] font-semibold text-print"
          >
            Make the choice
          </button>
        </main>
      )}

      {(step === 'choose' || step === 'splitting') && (
        <main className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col gap-10 px-6 pb-16 sm:px-12">
          <div className="flex flex-col items-center gap-3 text-center">
            <h1 className="display text-[clamp(36px,5vw,56px)] leading-none">You're at a crossroads</h1>
            <p className="font-serif text-xl text-graphite">
              {step === 'splitting' ? 'Playing out both timelines. This takes a few seconds.' : 'Which do you take?'}
            </p>
          </div>
          <div className="grid flex-1 grid-cols-1 md:grid-cols-2" aria-busy={step === 'splitting'}>
            <button
              type="button"
              onClick={() => handleChoice('red_pill')}
              disabled={step === 'splitting'}
              className={cn(
                'flex min-h-[260px] flex-col items-start justify-end gap-3 rounded-t-[3px] bg-plate-red p-10 text-left text-ink md:rounded-l-[3px] md:rounded-tr-none',
                step === 'splitting' && choice !== 'red_pill' && 'opacity-50'
              )}
            >
              <span className="display text-[clamp(36px,5vw,64px)] leading-none">The red pill</span>
              <span className="font-serif text-lg">See how far it goes.</span>
            </button>
            <button
              type="button"
              onClick={() => handleChoice('blue_pill')}
              disabled={step === 'splitting'}
              className={cn(
                'flex min-h-[260px] flex-col items-start justify-end gap-3 rounded-b-[3px] bg-plate-cyan p-10 text-left text-ink md:rounded-r-[3px] md:rounded-bl-none',
                step === 'splitting' && choice !== 'blue_pill' && 'opacity-50'
              )}
            >
              <span className="display text-[clamp(36px,5vw,64px)] leading-none">The blue pill</span>
              <span className="font-serif text-lg">Wake up where you were.</span>
            </button>
          </div>
        </main>
      )}

      {step === 'split' && redTimeline && cyanTimeline && (
        <main className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col gap-9 px-6 pb-12 sm:px-12">
          <div className="flex flex-col items-center gap-2.5 text-center">
            <h1 className="display text-[clamp(36px,5vw,56px)] leading-none">Both of you exist now</h1>
            <p className="font-serif text-xl text-graphite">
              You took the {choice === 'red_pill' ? 'red' : 'blue'} pill. Here is the month that followed, and the month
              that didn't.
            </p>
          </div>
          <div className="grid flex-1 grid-cols-1 overflow-hidden md:grid-cols-2">
            <SplitPanel
              timeline={redTimeline}
              tone="red"
              caption={choice === 'red_pill' ? 'The one you chose: red pill' : "The one you didn't: red pill"}
              onExplore={handleExplore}
              busy={finishing}
            />
            <SplitPanel
              timeline={cyanTimeline}
              tone="cyan"
              caption={choice === 'blue_pill' ? 'The one you chose: blue pill' : "The one you didn't: blue pill"}
              onExplore={handleExplore}
              busy={finishing}
            />
          </div>
        </main>
      )}
    </div>
  );
}

function SplitPanel({
  timeline,
  tone,
  caption,
  onExplore,
  busy,
}: {
  timeline: OnboardingTimeline;
  tone: 'red' | 'cyan';
  caption: string;
  onExplore: (id: string) => void;
  busy: boolean;
}) {
  const posts = (timeline.metadata?.posts ?? []).slice(0, 2);
  const name = timeline.name || 'Timeline';

  return (
    <section
      aria-label={name}
      className={cn(
        'flex flex-col gap-5 p-8 text-ink sm:p-10',
        tone === 'red' ? 'split-in-left bg-plate-red md:rounded-l-[3px]' : 'split-in-right bg-plate-cyan md:rounded-r-[3px]'
      )}
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="display text-[clamp(28px,3vw,40px)] leading-none">{name}</h2>
        <span className="text-[32px] font-bold tabular-nums">{formatProbability(timeline.probabilityScore)}</span>
      </div>
      <p className="text-[15px] font-semibold">{caption}</p>
      {posts.map((post, i) => (
        <article key={i} className="flex flex-col gap-2 rounded-[3px] bg-print px-5 py-4">
          {post.date && <span className="text-[13px] text-graphite">{post.date}</span>}
          <p className="font-serif text-lg leading-[1.6]">{post.content}</p>
        </article>
      ))}
      <button
        type="button"
        onClick={() => onExplore(timeline.id)}
        disabled={busy}
        className="mt-auto inline-flex min-h-[52px] items-center self-start rounded-[3px] bg-ink px-6 text-base font-semibold text-print disabled:opacity-60"
      >
        Explore {name}
      </button>
    </section>
  );
}
