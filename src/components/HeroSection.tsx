import { useEffect, useRef } from "react";
import gsap from "gsap";
import { GitFork, Sparkles, Layers } from "lucide-react";

export default function HeroSection({ 
  onExplore,
  scrollToFeed 
}: { 
  onExplore: () => void;
  scrollToFeed?: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

    tl.from(badgeRef.current, { y: -20, opacity: 0, duration: 0.6 })
      .from(headingRef.current, { y: 40, opacity: 0, duration: 0.8 }, "-=0.3")
      .from(subtitleRef.current, { y: 30, opacity: 0, duration: 0.6 }, "-=0.4")
      .from(ctaRef.current, { y: 20, opacity: 0, duration: 0.5 }, "-=0.3");
  }, []);

  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center px-6 text-center">
      {/* Badge */}
      <div ref={badgeRef} className="glass px-4 py-1.5 rounded-full flex items-center gap-2 mb-8">
        <Sparkles className="w-3.5 h-3.5 text-accent" />
        <span className="text-xs font-mono text-muted-foreground tracking-wider">MULTIVERSE SOCIAL NETWORK</span>
      </div>

      {/* Title */}
      <h1
        ref={headingRef}
        className="text-5xl sm:text-7xl md:text-8xl font-bold tracking-tight leading-[0.9] mb-6"
      >
        <span className="text-foreground">Chrono</span>
        <span className="neon-text text-primary">Fork</span>
      </h1>

      {/* Subtitle */}
      <p ref={subtitleRef} className="max-w-xl text-muted-foreground text-lg sm:text-xl leading-relaxed mb-10">
        Every decision creates a new timeline.
        <br />
        <span className="text-foreground/70">Explore the multiverse of your life choices.</span>
      </p>

      {/* CTA */}
      <div ref={ctaRef} className="flex flex-col sm:flex-row items-center gap-4">
        <button
          onClick={onExplore}
          className="holo-gradient px-8 py-3.5 rounded-lg font-semibold text-primary-foreground flex items-center gap-2 hover:scale-105 active:scale-95 transition-transform neon-glow"
        >
          <GitFork className="w-5 h-5" />
          Start Exploring
        </button>
        <button
          onClick={scrollToFeed}
          className="glass glass-hover px-8 py-3.5 rounded-lg font-semibold text-foreground/80 flex items-center gap-2 hover:scale-105 active:scale-95 transition-transform"
        >
          <Layers className="w-5 h-5" />
          See How It Works
        </button>
      </div>

      {/* Scroll hint */}
      <div className="absolute bottom-12 flex flex-col items-center gap-2 text-muted-foreground/50">
        <span className="text-xs font-mono tracking-widest">SCROLL</span>
        <div className="w-px h-8 bg-gradient-to-b from-muted-foreground/30 to-transparent" />
      </div>
    </section>
  );
}
