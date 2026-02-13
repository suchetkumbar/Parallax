import { useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import ConstellationBg from "@/components/ConstellationBg";
import HeroSection from "@/components/HeroSection";
import TimelineFeed from "@/components/TimelineFeed";
import Navbar from "@/components/Navbar";
import { useUserStore } from "@/stores/userStore";

const Index = () => {
  const feedRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { user, token } = useUserStore();

  const scrollToFeed = () => {
    feedRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleStartExploring = () => {
    if (token && user) {
      if (!user.onboardingComplete) {
        navigate("/onboarding");
      } else {
        navigate("/timeline");
      }
    } else {
      navigate("/signup");
    }
  };

  return (
    <div className="relative min-h-screen bg-background grid-bg scanlines overflow-x-hidden">
      <ConstellationBg />
      <Navbar />
      <HeroSection onExplore={handleStartExploring} scrollToFeed={scrollToFeed} />
      <div ref={feedRef}>
        <TimelineFeed />
      </div>
      {/* Footer */}
      <footer className="py-12 text-center text-xs font-mono text-muted-foreground/40">
        PARALLAX v0.1 — Every choice matters
      </footer>
    </div>
  );
};

export default Index;
