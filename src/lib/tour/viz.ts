import type { StopFacts } from "@/lib/tour/types";

/**
 * Per-stop data view (design.md §16, §18, R14.3). Pure: the card only draws what this returns.
 * It carries no text: the validated facts line already says the numbers.
 */
export interface StopViz {
  /** Width of the "still open" part of the bar, 0–100. */
  openPct: number;
}

function clampPct(x: number): number {
  if (!Number.isFinite(x)) return 0;
  return Math.min(100, Math.max(0, Math.round(x)));
}

export function stopViz(f: StopFacts): StopViz {
  if (f.count <= 0 || f.openCount <= 0) return { openPct: 0 };
  // A single open record still shows as a sliver, so "some open" never draws as "none open".
  return { openPct: Math.max(1, clampPct((f.openCount / f.count) * 100)) };
}
