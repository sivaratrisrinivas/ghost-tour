/**
 * Rule definitions (design.md §4). Deterministic matchers and templates, no AI (R3.1).
 *
 * Templates get numbers and dates only from StopFacts (R4.5). They contain no digits and no
 * number words; the validator rejects both.
 */
import { formatMonthYear, renderWinters } from "@/lib/tour/facts";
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

/**
 * DOB complaint category codes per rule. Each label was checked against the official DOB table
 * in src/lib/data/dob-categories.ts; codes whose label doesn't name the condition are left out.
 */
export const DOB_RULE_CODES = {
  /** 94 Plumbing: Defective/Leaking/Not Maintained */
  "leaks-mold": new Set(["94"]),
  /** 58 Boiler: Defective/Inoperative/No Permit */
  "heat-hot-water": new Set(["58"]),
  /**
   * 3A Unlicensed/ILLEGAL/Improper Electrical Work in Progress, 52 Sprinkler System Inadequate,
   * 56 Boiler: Fumes/Smoke/Carbon Monoxide, 59 Electrical Wiring: Defective/Exposed In Progress,
   * 60 Electrical Work: Improper, 61 Electrical Work: Unlicensed, In-Progress,
   * 65 Gas Hook-Up/Piping Illegal or Defective
   */
  "electrical-fire-gas": new Set(["3A", "52", "56", "59", "60", "61", "65"]),
} as const;

function dobIn(r: EvidenceRecord, codes: ReadonlySet<string>): boolean {
  return r.dataset === "eabe-havv" && typeof r.dobCategory === "string" && codes.has(r.dobCategory.toUpperCase());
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
  return dobIn(r, DOB_RULE_CODES["leaks-mold"]);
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
  return dobIn(r, DOB_RULE_CODES["heat-hot-water"]);
}

/** At this many heat-season records, no-heat looks like a pattern rather than a one-off. */
/** Records in this many recent winters make the heat stop high priority (R10.3). */
const HEAT_PATTERN_WINTERS = 2;

// ---------- pests ----------

const HPD_PEST = /ROACH|\bMICE\b|\bMOUSE\b|\bRATS?\b|BEDBUG|BED BUG|VERMIN|\bPESTS?\b|RODENT/;
/** "FILE ANNUAL BEDBUG REPORT" is paperwork, not evidence of bedbugs. */
const HPD_PEST_EXCLUDE = /BED ?BUG REPORT/;

function matchesPests(r: EvidenceRecord): boolean {
  if (r.dataset === "wvxf-dwi5") {
    const s = text(r.summary);
    return HPD_PEST.test(s) && !HPD_PEST_EXCLUDE.test(s);
  }
  if (r.dataset === "erm2-nwe9") {
    const type = text(r.complaintType);
    return type === "RODENT" || (type === "UNSANITARY CONDITION" && text(r.descriptor) === "PESTS");
  }
  return false;
}

// ---------- class-c-open ----------

function matchesClassCOpen(r: EvidenceRecord): boolean {
  return r.dataset === "wvxf-dwi5" && r.hpdClass === "C" && r.open === true;
}

// ---------- electrical-fire-gas ----------

const HPD_ELEC = /ELECTRIC|OUTLET|WIRING|\bGAS\b|SMOKE DETECTOR|CARBON MONOXIDE|FIRE/;
/**
 * Heat-supply orders mention "GAS OR ELECTRICAL HEATING"; lead paint and sign-posting orders
 * ("POST A NOTICE OF CARBON MONOXIDE ... REQUIREMENTS") are not about the wiring or detectors.
 */
const HPD_ELEC_EXCLUDE = /SUPPLY OF HEAT|LEAD-BASED PAINT|\bPOST\b.{0,40}\bNOTICE\b/;
const ELEC_311 = new Map<string, Set<string> | "any">([
  ["ELECTRIC", "any"],
  ["SAFETY", new Set(["SMOKE DETECTOR", "CARBON MONOXIDE DETECTOR", "FIRE ESCAPE", "SPRINKLER"])],
  ["GENERAL", new Set(["COOKING GAS"])],
  ["APPLIANCE", new Set(["ELECTRIC/GAS RANGE"])],
]);

function matchesElectrical(r: EvidenceRecord): boolean {
  if (r.dataset === "wvxf-dwi5") {
    const s = text(r.summary);
    return HPD_ELEC.test(s) && !HPD_ELEC_EXCLUDE.test(s);
  }
  if (r.dataset === "erm2-nwe9") {
    const allowed = ELEC_311.get(text(r.complaintType));
    return allowed === "any" || (allowed !== undefined && allowed.has(text(r.descriptor)));
  }
  return dobIn(r, DOB_RULE_CODES["electrical-fire-gas"]);
}

// ---------- rule table (order = tie-break order, R3.7) ----------

export const RULES: Rule[] = [
  {
    id: "leaks-mold",
    area: "Bathroom & ceilings",
    icon: "bathroom",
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
    icon: "radiator",
    matches: matchesHeat,
    severity: (f) => (f.winterStarts.length >= HEAT_PATTERN_WINTERS ? "high" : "medium"),
    look: () =>
      "Check that the radiators have working valves, then run the hot tap in the kitchen and bathroom and see how long it takes to get hot.",
    ask: (f) =>
      `There ${f.count === 1 ? "is" : "are"} ${plural(f.count, "heat or hot-water record", "heat or hot-water records")}, ${renderWinters(f)}. Who do I call when the heat goes out, and how fast do they come?`,
  },
  {
    id: "pests",
    area: "Kitchen sink & cabinets",
    icon: "kitchen",
    matches: matchesPests,
    severity: (f) => (f.openCount > 0 ? "high" : "medium"),
    look: () =>
      "Open the cabinet under the kitchen sink and look along the baseboards for droppings, dead roaches, gnaw marks or traps.",
    ask: (f) =>
      `There ${f.count === 1 ? "is" : "are"} ${plural(f.count, "pest record", "pest records")} here, the latest in ${formatMonthYear(f.lastDate)}. When was the last extermination, and how often does it happen?`,
  },
  {
    id: "class-c-open",
    area: "Ask the broker",
    icon: "alert",
    matches: matchesClassCOpen,
    severity: () => "high",
    look: () =>
      "Open the records below and look for this flat's apartment number or floor. Check those spots in person before you leave.",
    ask: (f) =>
      `The city lists ${plural(f.openCount, "immediately hazardous violation", "immediately hazardous violations")} here as still open, the latest from ${formatMonthYear(f.lastDate)}. Have they been fixed, and can I see the paperwork?`,
  },
  {
    id: "electrical-fire-gas",
    area: "Smoke detector & outlets",
    icon: "outlet",
    matches: matchesElectrical,
    severity: (f) => (f.openCount > 0 ? "high" : "medium"),
    look: () =>
      "Press the test button on the smoke and carbon monoxide detectors, look for scorch marks or loose outlets, and check that the stove burners light.",
    ask: (f) =>
      `The city has ${plural(f.count, "electrical, gas or fire-safety record", "electrical, gas or fire-safety records")} here, the latest in ${formatMonthYear(f.lastDate)}. Do the detectors work, and has the wiring or gas been fixed?`,
  },
];
