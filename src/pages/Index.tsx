import { Link, useNavigate } from "react-router-dom";
import Plates from "@/components/Plates";
import { useUserStore } from "@/stores/userStore";

const STEPS = [
  {
    title: "Write the decision",
    body: "Take the offer in Lisbon, or stay and push for the promotion. Give it two to six options.",
    offset: 0,
  },
  {
    title: "Watch it split",
    body: "Each option becomes a timeline with a month of posts, events and how likely it really was.",
    offset: 5,
  },
  {
    title: "Talk to the other you",
    body: "Ask the self who moved what the first winter was like. Merge timelines when they stop making sense apart.",
    offset: 10,
  },
];

const Index = () => {
  const navigate = useNavigate();
  const { user, token } = useUserStore();
  const signedIn = Boolean(token && user);

  const start = () => {
    if (!signedIn) navigate("/signup");
    else navigate(user!.onboardingComplete ? "/timeline" : "/onboarding");
  };

  return (
    <div className="flex min-h-screen flex-col bg-stock">
      <header className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-6 px-6 py-7 sm:px-10">
        <span className="display text-xl">Parallax</span>
        <nav aria-label="Main" className="flex items-center gap-2">
          <a href="#how" className="px-3.5 py-3 text-[15px] no-underline hover:underline">
            How it works
          </a>
          {signedIn ? (
            <Link
              to="/timeline"
              className="rounded-[3px] border-[1.5px] border-ink px-[18px] py-3 text-[15px] font-semibold no-underline hover:bg-accent"
            >
              Your timelines
            </Link>
          ) : (
            <Link
              to="/login"
              className="rounded-[3px] border-[1.5px] border-ink px-[18px] py-3 text-[15px] font-semibold no-underline hover:bg-accent"
            >
              Log in
            </Link>
          )}
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-[1280px] flex-col gap-12 px-6 pb-24 pt-8 sm:px-10 sm:pt-12">
        <Plates
          as="h1"
          text="Parallax"
          follow
          offset={8}
          className="display text-[clamp(72px,15vw,220px)] leading-[0.88] tracking-[-0.03em]"
        />

        <div className="flex flex-wrap items-end justify-between gap-10">
          <p className="max-w-[620px] font-serif text-[clamp(22px,2.4vw,30px)] leading-[1.4]">
            Post a decision you are facing. Parallax plays out each choice as its own timeline, so you can read the
            month you didn't live and ask the version of you who chose differently.
          </p>
          <button
            type="button"
            onClick={start}
            className="edge-plates inline-flex min-h-14 items-center rounded-[3px] bg-ink px-7 text-[17px] font-semibold text-print"
          >
            {signedIn ? "Open your timelines" : "Make your first decision"}
          </button>
        </div>
      </main>

      <section id="how" aria-labelledby="how-title" className="border-t-[1.5px] border-ink bg-print">
        <h2 id="how-title" className="sr-only">
          How it works
        </h2>
        <ol className="mx-auto grid max-w-[1280px] grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-10 px-6 pb-20 pt-16 sm:px-10">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex flex-col gap-3">
              <Plates text={String(i + 1)} offset={step.offset} className="display text-[56px] leading-none" />
              <h3 className="text-[22px] font-bold">{step.title}</h3>
              <p className="font-serif text-lg leading-[1.65] text-graphite">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="mx-auto w-full max-w-[1280px] px-6 py-10 text-sm text-graphite sm:px-10">
        Parallax. Every decision you post splits your life into timelines.
      </footer>
    </div>
  );
};

export default Index;
