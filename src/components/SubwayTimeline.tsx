import { useEffect, useRef } from "react";
import gsap from "gsap";

interface TimelineNode {
  id: string;
  x: number;
  y: number;
  color: string;
  label: string;
  isDecision?: boolean;
  isMerge?: boolean;
}

interface TimelineBranch {
  from: string;
  to: string;
  color: string;
}

const NODES: TimelineNode[] = [
  { id: "1", x: 80, y: 200, color: "#00F5FF", label: "Born" },
  { id: "2", x: 200, y: 200, color: "#00F5FF", label: "College" },
  { id: "3", x: 340, y: 200, color: "#00F5FF", label: "First Job", isDecision: true },
  { id: "4a", x: 480, y: 120, color: "#B537F2", label: "Startup" },
  { id: "4b", x: 480, y: 280, color: "#FF2E97", label: "Corp Life" },
  { id: "5a", x: 620, y: 80, color: "#B537F2", label: "IPO 🚀", isDecision: true },
  { id: "5b", x: 620, y: 280, color: "#FF2E97", label: "Promoted" },
  { id: "6a1", x: 760, y: 40, color: "#39FF14", label: "Retire Early" },
  { id: "6a2", x: 760, y: 140, color: "#FFD700", label: "New Venture" },
  { id: "6b", x: 760, y: 280, color: "#FF2E97", label: "Burnout" },
  { id: "7", x: 900, y: 200, color: "#00F5FF", label: "Now ★", isMerge: true },
];

const BRANCHES: TimelineBranch[] = [
  { from: "1", to: "2", color: "#00F5FF" },
  { from: "2", to: "3", color: "#00F5FF" },
  { from: "3", to: "4a", color: "#B537F2" },
  { from: "3", to: "4b", color: "#FF2E97" },
  { from: "4a", to: "5a", color: "#B537F2" },
  { from: "4b", to: "5b", color: "#FF2E97" },
  { from: "5a", to: "6a1", color: "#39FF14" },
  { from: "5a", to: "6a2", color: "#FFD700" },
  { from: "5b", to: "6b", color: "#FF2E97" },
  { from: "6a1", to: "7", color: "#39FF14" },
  { from: "6a2", to: "7", color: "#FFD700" },
  { from: "6b", to: "7", color: "#FF2E97" },
];

function getNode(id: string) {
  return NODES.find((n) => n.id === id)!;
}

export default function SubwayTimeline() {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;

    // Animate paths drawing
    const paths = svgRef.current.querySelectorAll(".timeline-path");
    paths.forEach((path) => {
      const el = path as SVGPathElement;
      const length = el.getTotalLength();
      gsap.set(el, { strokeDasharray: length, strokeDashoffset: length });
      gsap.to(el, {
        strokeDashoffset: 0,
        duration: 1.5,
        ease: "power2.inOut",
        delay: 0.3,
      });
    });

    // Animate nodes
    const nodes = svgRef.current.querySelectorAll(".timeline-node");
    gsap.from(nodes, {
      scale: 0,
      opacity: 0,
      duration: 0.6,
      ease: "back.out(1.7)",
      stagger: 0.08,
      delay: 0.5,
      transformOrigin: "center",
    });

    // Animate labels
    const labels = svgRef.current.querySelectorAll(".timeline-label");
    gsap.from(labels, {
      opacity: 0,
      y: 10,
      duration: 0.4,
      stagger: 0.08,
      delay: 0.8,
    });
  }, []);

  return (
    <div ref={containerRef} className="w-full overflow-x-auto py-8 scrollbar-hide">
      <svg
        ref={svgRef}
        viewBox="0 0 1000 340"
        className="w-full min-w-[700px] h-auto"
        style={{ filter: "drop-shadow(0 0 8px rgba(0, 245, 255, 0.15))" }}
      >
        <defs>
          {["#00F5FF", "#B537F2", "#FF2E97", "#39FF14", "#FFD700"].map((c) => (
            <filter key={c} id={`glow-${c.slice(1)}`}>
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          ))}
        </defs>

        {/* Branches */}
        {BRANCHES.map((b) => {
          const from = getNode(b.from);
          const to = getNode(b.to);
          const midX = (from.x + to.x) / 2;
          const d = `M${from.x},${from.y} C${midX},${from.y} ${midX},${to.y} ${to.x},${to.y}`;
          return (
            <path
              key={`${b.from}-${b.to}`}
              className="timeline-path"
              d={d}
              stroke={b.color}
              strokeWidth={2.5}
              fill="none"
              opacity={0.7}
              filter={`url(#glow-${b.color.slice(1)})`}
            />
          );
        })}

        {/* Nodes */}
        {NODES.map((node) => (
          <g key={node.id} className="timeline-node cursor-pointer" style={{ transformOrigin: `${node.x}px ${node.y}px` }}>
            {/* Outer glow ring */}
            <circle cx={node.x} cy={node.y} r={node.isDecision ? 16 : node.isMerge ? 14 : 10} fill="none" stroke={node.color} strokeWidth={1} opacity={0.3}>
              {node.isDecision && (
                <animate attributeName="r" values="16;22;16" dur="2s" repeatCount="indefinite" />
              )}
              {node.isDecision && (
                <animate attributeName="opacity" values="0.3;0;0.3" dur="2s" repeatCount="indefinite" />
              )}
            </circle>
            {/* Node circle */}
            <circle
              cx={node.x}
              cy={node.y}
              r={node.isDecision ? 8 : node.isMerge ? 10 : 6}
              fill={node.color}
              filter={`url(#glow-${node.color.slice(1)})`}
            />
            {node.isDecision && (
              <text x={node.x} y={node.y + 1} textAnchor="middle" dominantBaseline="middle" fill="#0A0E27" fontSize="8" fontWeight="bold" fontFamily="JetBrains Mono">⑂</text>
            )}
            {node.isMerge && (
              <text x={node.x} y={node.y + 1} textAnchor="middle" dominantBaseline="middle" fill="#0A0E27" fontSize="10" fontWeight="bold">✦</text>
            )}
            {/* Label */}
            <text
              className="timeline-label"
              x={node.x}
              y={node.y + (node.y < 200 ? -20 : 24)}
              textAnchor="middle"
              fill={node.color}
              fontSize="10"
              fontFamily="Space Grotesk"
              fontWeight="500"
              opacity={0.9}
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
