/**
 * Rule definitions (design.md §4). Deterministic matchers and templates, no AI (R3.1).
 *
 * Templates get numbers and dates only from StopFacts (R4.5). They contain no digits and no
 * number words; the validator rejects both.
 */
import { formatMonthYear } from "@/lib/tour/facts";
import type { EvidenceRecord, RuleId, Severity, StopFacts } from "@/lib/tour/types";

export interface Rule {
  id: RuleId;
  area: string;
  icon: string;
  /** Pure. May throw on junk input; the engine catches and skips the record (R3.8). */
  matches(r: EvidenceRecord): boolean;
  severity(f: StopFacts, evidence: EvidenceRecord[]): Severity;
  look(f: StopFacts): string;
  ask(f: StopFacts): string;
}

/** Uppercase text of a field, or "" if it isn't a string. */
function text(v: unknown): string {
  return typeof v === "string" ? v.toUpperCase() : "";
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

// ---------- leaks-mold ----------

const HPD_LEAK = /LEAK|MOLD|MOULD|PLASTER|WATER DAMAGE|DAMP|SEEP/;
const LEAK_311_TYPES = new Set(["WATER LEAK", "PAINT/PLASTER"]);

function matchesLeak(r: EvidenceRecord): boolean {
  if (r.dataset === "wvxf-dwi5") return HPD_LEAK.test(text(r.summary).replaceAll("HOT WATER", ""));
  if (r.dataset === "erm2-nwe9") {
    const type = text(r.complaintType);
    const desc = text(r.descriptor);
    return (
      LEAK_311_TYPES.has(type) ||
      (type === "UNSANITARY CONDITION" && desc === "MOLD") ||
      (type === "PLUMBING" && /LEAK|DAMP/.test(desc))
    );
  }
  return false; // DOB codes are mapped in task 12, only once verified against the PDF.
}

// ---------- heat-hot-water ----------

const HPD_HEAT = /\bHEAT\b|HOT WATER/;
/** "PAINT METAL ... HEAT RISER" is a paint order, not a no-heat record. */
const HPD_HEAT_EXCLUDE = /PAINT METAL/;
const HEAT_311_PLUMBING = new Set(["RADIATOR", "STEAM PIPE/RISER"]);

function matchesHeat(r: EvidenceRecord): boolean {
  if (r.dataset === "wvxf-dwi5") {
    const s = text(r.summary);
    return HPD_HEAT.test(s) && !HPD_HEAT_EXCLUDE.test(s);
  }
  if (r.dataset === "erm2-nwe9") {
    const type = text(r.complaintType);
    return type === "HEAT/HOT WATER" || (type === "PLUMBING" && HEAT_311_PLUMBING.has(text(r.descriptor)));
  }
  return false;
}

/** At this many heat-season records, no-heat looks like a pattern rather than a one-off. */
const HEAT_PATTERN_MIN = 3;

// ---------- rule table (order = tie-break order, R3.7) ----------

export const RULES: Rule[] = [
  {
    id: "leaks-mold",
    area: "Bathroom & ceilings",
    icon: "drop",
    matches: matchesLeak,
    severity: (f) => (f.openCount > 0 ? "high" : "medium"),
    look: () =>
      "Look up at the bathroom and kitchen ceilings and under the sink for stains, bubbling paint or soft plaster.",
    ask: (f) =>
      `The city has ${plural(f.count, "leak or mold record", "leak or mold records")} here, the latest in ${formatMonthYear(f.lastDate)}. What was fixed, and when?`,
  },
  {
    id: "heat-hot-water",
    area: "Radiators & hot water",
    icon: "flame",
    matches: matchesHeat,
    severity: (f) => (f.heatSeasonCount >= HEAT_PATTERN_MIN ? "high" : "medium"),
    look: () =>
      "Check that the radiators have working valves, then run the hot tap in the kitchen and bathroom and see how long it takes to get hot.",
    ask: (f) =>
      `There ${f.count === 1 ? "is" : "are"} ${plural(f.count, "heat or hot-water record", "heat or hot-water records")}, ${f.heatSeasonCount} in heating season (Oct–May). Who do I call when the heat goes out, and how fast do they come?`,
  },
];
