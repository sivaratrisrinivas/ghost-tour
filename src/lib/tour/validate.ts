/**
 * "No claim without a record" (product.md, design.md §5, R4.1–4.5).
 * A stop is shown only if every number and date in its text can be traced to its own evidence.
 */
import { computeFacts, formatMonthYear } from "@/lib/tour/facts";
import { OPEN_DATA_ORIGIN, type EvidenceRecord, type Stop, type StopFacts } from "@/lib/tour/types";

export type Validation = { ok: true } | { ok: false; reason: string };

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_YEAR = /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})\b/g;
/** Number words would slip past the digit check, so they are banned outright. */
const NUMBER_WORDS =
  /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundreds?|thousands?|millions?|dozens?|several|once|twice|thrice|first|second|third)\b/i;

export function stopText(stop: Pick<Stop, "factsLine" | "look" | "ask">): string {
  return `${stop.factsLine}\n${stop.look}\n${stop.ask}`;
}

/** Numbers a stop's text may contain: its facts, its evidence years, its record IDs. */
export function allowedNumbers(stop: Pick<Stop, "evidence" | "facts">): Set<string> {
  const f = stop.facts;
  const s = new Set<string>([String(f.count), String(f.openCount), String(f.heatSeasonCount)]);
  // R10: the winters count and the years of each recent winter that has a record.
  const winters = Array.isArray(f.winterStarts) ? f.winterStarts : [];
  s.add(String(winters.length));
  for (const y of winters) {
    s.add(String(y));
    s.add(String(y + 1));
  }
  for (const r of stop.evidence) {
    s.add(r.date.slice(0, 4));
    s.add(r.id);
  }
  return s;
}

export function allowedMonthYears(stop: Pick<Stop, "evidence">): Set<string> {
  return new Set(stop.evidence.map((r) => formatMonthYear(r.date)));
}

/** Text-only checks, shared with the AI gate. */
export function validateText(text: string, stop: Pick<Stop, "evidence" | "facts">): Validation {
  const nums = allowedNumbers(stop);
  for (const m of text.matchAll(/\d+/g)) {
    if (!nums.has(m[0])) return { ok: false, reason: `number "${m[0]}" is not in the evidence` };
  }
  const months = allowedMonthYears(stop);
  for (const m of text.matchAll(MONTH_YEAR)) {
    const my = `${m[1]} ${m[2]}`;
    if (!months.has(my)) return { ok: false, reason: `date "${my}" is not an evidence date` };
  }
  const w = NUMBER_WORDS.exec(text);
  if (w) return { ok: false, reason: `number word "${w[0]}" is not allowed; use counts from evidence` };
  return { ok: true };
}

/** Why a record can't be used as evidence (R4.2), or null if it can. Total: never throws on junk. */
export function recordProblem(r: unknown): string | null {
  if (!r || typeof r !== "object") return "evidence record is not an object";
  const { id, date, sourceUrl } = r as Partial<Record<keyof EvidenceRecord, unknown>>;
  if (typeof id !== "string" || !id.trim()) return "evidence record without an ID";
  if (typeof date !== "string" || !ISO_DAY.test(date)) return `record ${id} has no valid date`;
  if (typeof sourceUrl !== "string" || !sourceUrl.startsWith(`${OPEN_DATA_ORIGIN}/`)) {
    return `record ${id} has no data.cityofnewyork.us link`;
  }
  if (!sourceUrl.includes(encodeURIComponent(id))) return `record ${id} link does not point to that record`;
  return null;
}

function sameFacts(f: StopFacts, g: StopFacts | undefined): boolean {
  return (
    !!g &&
    f.count === g.count &&
    f.openCount === g.openCount &&
    f.firstDate === g.firstDate &&
    f.lastDate === g.lastDate &&
    f.heatSeasonCount === g.heatSeasonCount &&
    f.asOf === g.asOf &&
    f.oldestOpenDate === g.oldestOpenDate &&
    Array.isArray(g.winterStarts) &&
    f.winterStarts.join(",") === g.winterStarts.join(",")
  );
}

/** `asOf`, when given, is the tour day: a stop computed for another day is rejected. */
export function validateStop(stop: Stop, asOf?: string): Validation {
  // R4.1
  if (!Array.isArray(stop.evidence) || stop.evidence.length === 0) {
    return { ok: false, reason: "stop has no evidence records" };
  }
  // R4.2
  for (const r of stop.evidence) {
    const problem = recordProblem(r);
    if (problem) return { ok: false, reason: problem };
  }
  // R4.5, R10.5: facts are recomputed, never trusted. Only the reference day comes from the stop.
  const day = stop.facts?.asOf;
  if (typeof day !== "string" || !ISO_DAY.test(day) || (asOf !== undefined && day !== asOf)) {
    return { ok: false, reason: "facts were not computed for the tour day" };
  }
  if (!sameFacts(computeFacts(stop.evidence, day), stop.facts)) {
    return { ok: false, reason: "facts do not match evidence" };
  }
  // R4.3
  return validateText(stopText(stop), stop);
}
