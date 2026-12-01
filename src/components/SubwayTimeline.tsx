import type { KeyboardEvent } from "react";
import type { Timeline } from "@/stores/timelineStore";
import { INKS, formatProbability, inkFor } from "@/lib/inks";

interface SubwayTimelineProps {
  timelines: Timeline[];
  activeTimelineId: string | null;
  onSelect: (id: string) => void;
}

interface PlacedNode {
  timeline: Timeline;
  x: number;
  y: number;
  parentId: string | null;
}

const COL = 220;
const ROW = 76;
const PAD_X = 40;
const PAD_Y = 44;

/** Lay timelines out as a tree: depth runs left to right, each leaf gets its own row. */
function layout(timelines: Timeline[]): PlacedNode[] {
  const ids = new Set(timelines.map((t) => t.id));
  const children = new Map<string | null, Timeline[]>();
  for (const t of timelines) {
    const parent = t.parentTimelineId && ids.has(t.parentTimelineId) ? t.parentTimelineId : null;
    children.set(parent, [...(children.get(parent) ?? []), t]);
  }
  const byAge = (a: Timeline, b: Timeline) => a.createdAt.localeCompare(b.createdAt);

  const placed: PlacedNode[] = [];
  let nextRow = 0;
  const place = (t: Timeline, depth: number, parentId: string | null): number => {
    const kids = (children.get(t.id) ?? []).sort(byAge);
    let row: number;
    if (kids.length === 0) {
      row = nextRow++;
    } else {
      const rows = kids.map((k) => place(k, depth + 1, t.id));
      row = rows[0]; // a parent continues straight into its first branch, like a subway line
    }
    placed.push({ timeline: t, x: PAD_X + depth * COL, y: PAD_Y + row * ROW, parentId });
    return row;
  };
  for (const root of (children.get(null) ?? []).sort(byAge)) place(root, 0, null);
  return placed;
}

export default function SubwayTimeline({ timelines, activeTimelineId, onSelect }: SubwayTimelineProps) {
  const nodes = layout(timelines);
  const byId = new Map(nodes.map((n) => [n.timeline.id, n]));
  const width = Math.max(...nodes.map((n) => n.x), 0) + COL + PAD_X;
  const height = Math.max(...nodes.map((n) => n.y), 0) + PAD_Y + 20;

  const onKey = (e: KeyboardEvent, id: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(id);
    }
  };

  return (
    <figure className="m-0 overflow-x-auto rounded-[3px] bg-print px-2 py-4">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        className="max-w-none"
        aria-label="Map of your timelines"
      >
        {nodes.map((n) => {
          const parent = n.parentId ? byId.get(n.parentId) : null;
          if (!parent) return null;
          const midX = (parent.x + n.x) / 2;
          return (
            <path
              key={`edge-${n.timeline.id}`}
              d={`M${parent.x},${parent.y} C${midX},${parent.y} ${midX},${n.y} ${n.x},${n.y}`}
              stroke={inkFor(n.timeline.colorCode)}
              strokeWidth={4}
              fill="none"
              style={{ mixBlendMode: "multiply" }}
            />
          );
        })}

        {nodes.map((n) => {
          const active = n.timeline.id === activeTimelineId;
          const ink = inkFor(n.timeline.colorCode);
          const name = n.timeline.name || (n.parentId ? "Untitled timeline" : "Prime");
          return (
            <g
              key={n.timeline.id}
              role="button"
              tabIndex={0}
              aria-pressed={active}
              aria-label={`${name}, ${formatProbability(n.timeline.probabilityScore)} likely`}
              onClick={() => onSelect(n.timeline.id)}
              onKeyDown={(e) => onKey(e, n.timeline.id)}
              className="cursor-pointer outline-none [&:focus-visible>circle]:stroke-[hsl(var(--plate-cyan))]"
            >
              <circle
                cx={n.x}
                cy={n.y}
                r={active ? 11 : 8}
                fill={active ? ink : "#F6F7F3"}
                stroke={ink === INKS.ink ? INKS.ink : ink}
                strokeWidth={3}
              />
              <text x={n.x + 18} y={n.y - 4} fill={INKS.ink} fontSize="14" fontFamily="Archivo, sans-serif" fontWeight={active ? 700 : 500}>
                {name.length > 22 ? `${name.slice(0, 21)}…` : name}
              </text>
              <text x={n.x + 18} y={n.y + 14} fill="#59605C" fontSize="12" fontFamily="Archivo, sans-serif">
                {formatProbability(n.timeline.probabilityScore)} likely
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="px-3 pt-2 text-sm text-graphite">
        Each line is a timeline. Select a stop to open it.
      </figcaption>
    </figure>
  );
}
