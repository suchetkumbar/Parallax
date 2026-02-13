import { useRef, useCallback } from "react";
import { GitFork, MessageCircle, Heart, Zap } from "lucide-react";

interface PostCardProps {
  author: string;
  avatar: string;
  content: string;
  timelineColor: string;
  probability?: number;
  likes?: number;
  forks?: number;
  comments?: number;
  isDecisionPoint?: boolean;
  onFork?: () => void;
}

export default function PostCard({
  author,
  avatar,
  content,
  timelineColor,
  probability,
  likes = 0,
  forks = 0,
  comments = 0,
  isDecisionPoint,
  onFork,
}: PostCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) * 0.05;
    const y = (e.clientY - rect.top - rect.height / 2) * 0.05;
    cardRef.current.style.transform = `translateY(-4px) translate(${x}px, ${y}px)`;
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (!cardRef.current) return;
    cardRef.current.style.transform = "translateY(0)";
  }, []);

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="glass glass-hover relative w-full max-w-md p-5 transition-all duration-300 cursor-pointer group"
      style={{ "--timeline-color": timelineColor } as React.CSSProperties}
    >
      {/* Timeline color accent bar */}
      <div
        className="absolute top-0 left-4 right-4 h-[2px] rounded-full opacity-60 group-hover:opacity-100 transition-opacity"
        style={{ background: timelineColor, boxShadow: `0 0 12px ${timelineColor}` }}
      />

      {isDecisionPoint && (
        <div className="absolute -top-2 -right-2 flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono bg-accent text-accent-foreground">
          <Zap className="w-3 h-3" /> FORK
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-3 mb-3">
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold"
          style={{ background: timelineColor, color: "#0A0E27" }}
        >
          {avatar}
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">{author}</p>
          {probability !== undefined && (
            <p className="text-xs font-mono text-muted-foreground">
              {probability}% probable
            </p>
          )}
        </div>
      </div>

      {/* Content */}
      <p className="text-sm text-foreground/80 leading-relaxed mb-4">{content}</p>

      {/* Actions */}
      <div className="flex items-center gap-5 text-muted-foreground">
        <button className="flex items-center gap-1.5 text-xs hover:text-destructive transition-colors">
          <Heart className="w-3.5 h-3.5" /> {likes}
        </button>
        <button className="flex items-center gap-1.5 text-xs hover:text-primary transition-colors">
          <MessageCircle className="w-3.5 h-3.5" /> {comments}
        </button>
        <button
          onClick={onFork}
          className="flex items-center gap-1.5 text-xs hover:text-accent transition-colors ml-auto"
        >
          <GitFork className="w-3.5 h-3.5" /> {forks} Fork
        </button>
      </div>
    </div>
  );
}
