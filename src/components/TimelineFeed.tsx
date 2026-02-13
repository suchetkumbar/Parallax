import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import PostCard from "./PostCard";
import SubwayTimeline from "./SubwayTimeline";
import DecisionModal from "./DecisionModal";
import { Layers, Map, Sparkles } from "lucide-react";

const MOCK_POSTS = [
  {
    author: "You (Timeline α)",
    avatar: "Y",
    content: "Just quit my corporate job to start a biotech startup. Everyone thinks I'm crazy but the potential is massive. Day 1 begins now. 🧬",
    timelineColor: "#00F5FF",
    probability: 100,
    likes: 342,
    forks: 28,
    comments: 56,
    isDecisionPoint: true,
  },
  {
    author: "You (Timeline β)",
    avatar: "Y",
    content: "Got the promotion to VP. Corner office, the whole deal. But staring at these glass walls wondering what could have been...",
    timelineColor: "#B537F2",
    probability: 67,
    likes: 189,
    forks: 12,
    comments: 34,
  },
  {
    author: "You (Timeline γ)",
    avatar: "Y",
    content: "Moved to Tokyo. Teaching English by day, building my app by night. The ramen here is unreal. Life feels infinite. 🗼",
    timelineColor: "#FF2E97",
    probability: 43,
    likes: 521,
    forks: 45,
    comments: 89,
  },
  {
    author: "You (Timeline δ)",
    avatar: "Y",
    content: "The startup just got acquired. $12M exit. Not life-changing money but enough to breathe. What's next?",
    timelineColor: "#39FF14",
    probability: 22,
    likes: 876,
    forks: 67,
    comments: 156,
    isDecisionPoint: true,
  },
];

const DECISION = {
  question: "Your startup got acquired. What do you do next?",
  options: [
    { label: "Start another company — go bigger this time", color: "#00F5FF", probability: 45 },
    { label: "Take a sabbatical — travel the world for a year", color: "#B537F2", probability: 35 },
    { label: "Join the acquiring company as CTO", color: "#FF2E97", probability: 20 },
  ],
};

export default function TimelineFeed() {
  const feedRef = useRef<HTMLDivElement>(null);
  const [showDecision, setShowDecision] = useState(false);
  const [activeView, setActiveView] = useState<"map" | "feed">("map");

  useEffect(() => {
    if (feedRef.current) {
      const cards = feedRef.current.querySelectorAll(".post-card-wrapper");
      gsap.from(cards, {
        y: 40,
        opacity: 0,
        duration: 0.6,
        stagger: 0.12,
        ease: "power2.out",
        delay: 0.2,
      });
    }
  }, [activeView]);

  return (
    <section className="relative min-h-screen px-4 sm:px-6 py-16 max-w-5xl mx-auto">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full holo-gradient flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-primary-foreground" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">Your Multiverse</h2>
        </div>

        {/* View toggle */}
        <div className="glass flex rounded-lg overflow-hidden">
          <button
            onClick={() => setActiveView("map")}
            className={`px-3 py-2 text-xs font-mono flex items-center gap-1.5 transition-colors ${
              activeView === "map" ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Map className="w-3.5 h-3.5" /> Map
          </button>
          <button
            onClick={() => setActiveView("feed")}
            className={`px-3 py-2 text-xs font-mono flex items-center gap-1.5 transition-colors ${
              activeView === "feed" ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> Feed
          </button>
        </div>
      </div>

      {activeView === "map" ? (
        <SubwayTimeline />
      ) : (
        <div ref={feedRef} className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {MOCK_POSTS.map((post, i) => (
            <div key={i} className="post-card-wrapper">
              <PostCard {...post} onFork={() => setShowDecision(true)} />
            </div>
          ))}
        </div>
      )}

      {/* Timeline legend */}
      <div className="mt-10 glass p-4 flex flex-wrap items-center gap-4 text-xs font-mono">
        <span className="text-muted-foreground">TIMELINES:</span>
        {[
          { label: "α Primary", color: "#00F5FF" },
          { label: "β Alternate", color: "#B537F2" },
          { label: "γ Divergent", color: "#FF2E97" },
          { label: "δ Emergent", color: "#39FF14" },
        ].map((t) => (
          <span key={t.label} className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ background: t.color, boxShadow: `0 0 6px ${t.color}` }} />
            <span style={{ color: t.color }}>{t.label}</span>
          </span>
        ))}
      </div>

      <DecisionModal
        isOpen={showDecision}
        onClose={() => setShowDecision(false)}
        question={DECISION.question}
        options={DECISION.options}
      />
    </section>
  );
}
