import { INKS } from "@/lib/inks";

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

// Example map. It is replaced by the user's real timelines in the data-wiring milestone.
const NODES: TimelineNode[] = [
  { id: "1", x: 80, y: 200, color: INKS.ink, label: "Born" },
  { id: "2", x: 200, y: 200, color: INKS.ink, label: "College" },
  { id: "3", x: 340, y: 200, color: INKS.ink, label: "First job", isDecision: true },
  { id: "4a", x: 480, y: 120, color: INKS.red, label: "Startup" },
  { id: "4b", x: 480, y: 280, color: INKS.cyan, label: "Corporate" },
  { id: "5a", x: 620, y: 80, color: INKS.red, label: "IPO", isDecision: true },
  { id: "5b", x: 620, y: 280, color: INKS.cyan, label: "Promoted" },
  { id: "6a1", x: 760, y: 40, color: INKS.ochre, label: "Retire early" },
  { id: "6a2", x: 760, y: 140, color: INKS.violet, label: "New venture" },
  { id: "6b", x: 760, y: 280, color: INKS.cyan, label: "Burnout" },
  { id: "7", x: 900, y: 200, color: INKS.ink, label: "Now", isMerge: true },
];

const BRANCHES: TimelineBranch[] = [
  { from: "1", to: "2", color: INKS.ink },
  { from: "2", to: "3", color: INKS.ink },
  { from: "3", to: "4a", color: INKS.red },
  { from: "3", to: "4b", color: INKS.cyan },
  { from: "4a", to: "5a", color: INKS.red },
  { from: "4b", to: "5b", color: INKS.cyan },
  { from: "5a", to: "6a1", color: INKS.ochre },
  { from: "5a", to: "6a2", color: INKS.violet },
  { from: "5b", to: "6b", color: INKS.cyan },
  { from: "6a1", to: "7", color: INKS.ochre },
  { from: "6a2", to: "7", color: INKS.violet },
  { from: "6b", to: "7", color: INKS.cyan },
];

function getNode(id: string) {
  return NODES.find((n) => n.id === id)!;
}

export default function SubwayTimeline() {
  return (
    <figure className="m-0 overflow-x-auto rounded-[3px] bg-print px-2 py-6">
      <svg
        viewBox="0 0 1000 340"
        className="h-auto w-full min-w-[700px]"
        role="img"
        aria-label="Map of timelines branching at each decision"
      >
        {BRANCHES.map((b) => {
          const from = getNode(b.from);
          const to = getNode(b.to);
          const midX = (from.x + to.x) / 2;
          const d = `M${from.x},${from.y} C${midX},${from.y} ${midX},${to.y} ${to.x},${to.y}`;
          return (
            <path
              key={`${b.from}-${b.to}`}
              d={d}
              stroke={b.color}
              strokeWidth={4}
              fill="none"
              style={{ mixBlendMode: "multiply" }}
            />
          );
        })}

        {NODES.map((node) => (
          <g key={node.id}>
            {node.isDecision || node.isMerge ? (
              <circle cx={node.x} cy={node.y} r={9} fill="#F6F7F3" stroke={node.color} strokeWidth={3} />
            ) : (
              <circle cx={node.x} cy={node.y} r={6} fill={node.color} />
            )}
            <text
              x={node.x}
              y={node.y + (node.y < 200 ? -18 : 28)}
              textAnchor="middle"
              fill={INKS.ink}
              fontSize="13"
              fontFamily="Archivo, sans-serif"
              fontWeight={node.isDecision ? 700 : 500}
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="px-4 pt-2 text-sm text-graphite">
        Hollow stops are decisions. Example map: your own timelines will appear here.
      </figcaption>
    </figure>
  );
}
