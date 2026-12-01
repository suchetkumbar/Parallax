/**
 * Stereograph inks. Timelines store a hex colorCode; older rows use the
 * previous neon palette, so map those onto the nearest ink.
 */
export const INKS = {
  ink: "#2B3532",
  red: "#E2503F",
  cyan: "#34B2D4",
  ochre: "#C7951C",
  violet: "#6D5BD0",
  green: "#3E8E6A",
} as const;

const LEGACY: Record<string, string> = {
  "#00F5FF": INKS.cyan,
  "#B537F2": INKS.violet,
  "#FF2E97": INKS.red,
  "#FF6B6B": INKS.red,
  "#39FF14": INKS.green,
  "#FFD700": INKS.ochre,
};

export function inkFor(colorCode?: string | null): string {
  if (!colorCode) return INKS.ink;
  return LEGACY[colorCode.toUpperCase()] ?? colorCode;
}

/** How far a timeline's plates drift apart: in register at 100%, up to 12px apart at 0%. */
export function divergenceOffset(probability?: number | null): number {
  const p = Math.min(100, Math.max(0, probability ?? 100));
  return Math.round(((100 - p) / 100) * 12);
}

/** Probability as a whole-number percentage. */
export function formatProbability(probability?: number | null): string {
  return `${Math.round(probability ?? 0)}%`;
}
