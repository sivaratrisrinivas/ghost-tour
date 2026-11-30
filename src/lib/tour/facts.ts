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

/** Newest first, ties broken by ID, so output is deterministic. */
export function sortEvidence(evidence: EvidenceRecord[]): EvidenceRecord[] {
  return [...evidence].sort((a, b) =>
    a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.dataset !== b.dataset ? (a.dataset < b.dataset ? -1 : 1) : a.id < b.id ? 1 : a.id > b.id ? -1 : 0,
  );
}

export function computeFacts(evidence: EvidenceRecord[]): StopFacts {
  let first = "";
  let last = "";
  let open = 0;
  let heat = 0;
  for (const r of evidence) {
    if (!first || r.date < first) first = r.date;
    if (!last || r.date > last) last = r.date;
    if (r.open) open++;
    if (inHeatSeason(r.date)) heat++;
  }
  return { count: evidence.length, openCount: open, firstDate: first, lastDate: last, heatSeasonCount: heat };
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "14 records, Mar 2022 – Jan 2026 (3 still open)" or "1 record, Jan 2026". */
export function renderFactsLine(f: StopFacts): string {
  const first = formatMonthYear(f.firstDate);
  const last = formatMonthYear(f.lastDate);
  const span = first === last ? last : `${first} – ${last}`;
  const open = f.openCount > 0 ? ` (${f.openCount} still open)` : "";
  return `${plural(f.count, "record", "records")}, ${span}${open}`;
}
