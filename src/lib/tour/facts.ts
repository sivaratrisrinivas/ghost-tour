/** Facts derived from evidence. The ONLY source of numbers and dates in stop text (R4.5). */
import type { EvidenceRecord, StopFacts } from "@/lib/tour/types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/** "2026-01-14" -> "Jan 2026". Input must be ISO yyyy-mm-dd. */
export function formatMonthYear(isoDate: string): string {
  const y = isoDate.slice(0, 4);
  const m = Number(isoDate.slice(5, 7));
  return `${MONTHS[m - 1]} ${y}`;
}

/** NYC heat season runs October 1 to May 31. */
export function inHeatSeason(isoDate: string): boolean {
  const m = Number(isoDate.slice(5, 7));
  return m >= 10 || m <= 5;
}

/** Heat season with start year Y runs Oct 1 Y – May 31 Y+1. null for June–September dates. */
export function heatSeasonStart(isoDate: string): number | null {
  const y = Number(isoDate.slice(0, 4));
  const m = Number(isoDate.slice(5, 7));
  return m >= 10 ? y : m <= 5 ? y - 1 : null;
}

/** How many heat seasons count as "recent winters" (R10.1). */
export const RECENT_WINTERS = 3;

/** Start years of the recent heat seasons as of a day: the current one (Oct–May) or the one that ended in May. */
export function recentWinterStarts(asOf: string): number[] {
  const latest = heatSeasonStart(asOf) ?? Number(asOf.slice(0, 4)) - 1;
  return Array.from({ length: RECENT_WINTERS }, (_, i) => latest - (RECENT_WINTERS - 1) + i);
}

/** 2024 -> "2024–2025" */
export function winterLabel(start: number): string {
  return `${start}–${start + 1}`;
}

export function todayIso(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** Newest first, ties broken by ID, so output is deterministic. */
export function sortEvidence(evidence: EvidenceRecord[]): EvidenceRecord[] {
  return [...evidence].sort((a, b) =>
    a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.dataset !== b.dataset ? (a.dataset < b.dataset ? -1 : 1) : a.id < b.id ? 1 : a.id > b.id ? -1 : 0,
  );
}

export function computeFacts(evidence: EvidenceRecord[], asOf: string = todayIso()): StopFacts {
  let first = "";
  let last = "";
  let open = 0;
  let heat = 0;
  let oldestOpen = "";
  const recent = new Set(recentWinterStarts(asOf));
  const winters = new Set<number>();
  for (const r of evidence) {
    if (!first || r.date < first) first = r.date;
    if (!last || r.date > last) last = r.date;
    if (r.open) {
      open++;
      if (!oldestOpen || r.date < oldestOpen) oldestOpen = r.date;
    }
    if (inHeatSeason(r.date)) heat++;
    const s = heatSeasonStart(r.date);
    if (s !== null && recent.has(s) && r.date <= asOf) winters.add(s);
  }
  return {
    count: evidence.length,
    openCount: open,
    firstDate: first,
    lastDate: last,
    heatSeasonCount: heat,
    asOf,
    oldestOpenDate: oldestOpen,
    winterStarts: [...winters].sort((a, b) => a - b),
  };
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/**
 * "14 records, Mar 2022 – Jan 2026 (3 still open). Oldest still open: since Mar 2022." or "1 record, Jan 2026".
 * Ages are month-year only, never "N years" (R10.4).
 */
export function renderFactsLine(f: StopFacts): string {
  const first = formatMonthYear(f.firstDate);
  const last = formatMonthYear(f.lastDate);
  const span = first === last ? last : `${first} – ${last}`;
  const open =
    f.openCount > 0 && f.oldestOpenDate
      ? ` (${f.openCount} still open). Oldest still open: since ${formatMonthYear(f.oldestOpenDate)}.`
      : "";
  return `${plural(f.count, "record", "records")}, ${span}${open}`;
}

/** R10.3: "spread over 2 recent winters (2024–2025, 2025–2026)" or "none of them in the recent winters". */
export function renderWinters(f: StopFacts): string {
  const n = f.winterStarts.length;
  if (n === 0) return "none of them in the recent winters";
  return `spread over ${plural(n, "recent winter", "recent winters")} (${f.winterStarts.map(winterLabel).join(", ")})`;
}
