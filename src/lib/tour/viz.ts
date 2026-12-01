import { formatMonthYear } from "@/lib/tour/facts";
import type { StopFacts } from "@/lib/tour/types";

/**
 * Per-stop data view (design.md §16, R14.3). Pure: the card only draws what this returns.
 * Every word with a number in it comes from StopFacts and is checked by the same validator
 * as stop text (property test), so the picture can't say more than the records do.
 */
export interface StopViz {
  /** Width of the "still open" part of the bar, 0–100. */
  openPct: number;
  /** Bar caption, e.g. "12 of 40 still open". */
  caption: string;
  /** Oldest open record on the line from the first record to the tour day; null when nothing is open. */
  oldestOpen: { pct: number; label: string } | null;
  /** Month-year of the stop's first record, the left end of that line. */
  startLabel: string;
}

const DAY = 86_400_000;

function days(iso: string): number {
  return Math.floor(Date.parse(`${iso}T00:00:00Z`) / DAY);
}

function clampPct(x: number): number {
  if (!Number.isFinite(x)) return 0;
  return Math.min(100, Math.max(0, Math.round(x)));
}

export function stopViz(f: StopFacts): StopViz {
  const openPct = f.count > 0 ? clampPct((f.openCount / f.count) * 100) : 0;
  let oldestOpen: StopViz["oldestOpen"] = null;
  if (f.openCount > 0 && f.oldestOpenDate) {
    const span = days(f.asOf) - days(f.firstDate);
    const pct = span > 0 ? clampPct(((days(f.oldestOpenDate) - days(f.firstDate)) / span) * 100) : 0;
    oldestOpen = { pct, label: `Oldest open: ${formatMonthYear(f.oldestOpenDate)}` };
  }
  return {
    openPct,
    caption: `${f.openCount} of ${f.count} still open`,
    oldestOpen,
    startLabel: formatMonthYear(f.firstDate),
  };
}

/** All text the data view shows, for the validator. */
export function vizText(v: StopViz): string {
  return [v.caption, v.oldestOpen?.label ?? "", v.startLabel].join(" ");
}
