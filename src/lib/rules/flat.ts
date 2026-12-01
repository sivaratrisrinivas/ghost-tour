/**
 * The "This flat" stop (design.md §11, R9.3–9.4). Pure, no I/O.
 * Built only from HPD records filed against the apartment the user typed. Templates take numbers
 * and dates from StopFacts only and never print the apartment, so validation is unchanged.
 */
import { dedupe, usable } from "@/lib/rules/engine";
import { computeFacts, formatMonthYear, renderFactsLine, sortEvidence, todayIso } from "@/lib/tour/facts";
import { FLAT_AREA, FLAT_SCOPE, sameApt } from "@/lib/tour/flat";
import { FLAT_STOP_ID, type EvidenceRecord, type Stop } from "@/lib/tour/types";

export function flatRecords(records: readonly unknown[], apt: string): EvidenceRecord[] {
  const input = Array.isArray(records) ? records : [];
  return sortEvidence(dedupe(input.filter(usable)).filter((r) => r.dataset === "wvxf-dwi5" && sameApt(r.apartment, apt)));
}

/** null when no HPD record names this apartment. */
export function buildFlatStop(records: readonly unknown[], apt: string, asOf: string = todayIso()): Stop | null {
  const evidence = flatRecords(records, apt);
  if (evidence.length === 0) return null;
  const f = computeFacts(evidence, asOf);
  const n = f.count === 1 ? "HPD violation" : "HPD violations";
  const open = f.openCount > 0 ? `, and lists ${f.openCount} as still open` : "";
  return {
    ruleId: FLAT_STOP_ID,
    area: FLAT_AREA,
    scope: FLAT_SCOPE,
    icon: "ghost",
    severity: f.openCount > 0 ? "high" : "medium",
    factsLine: renderFactsLine(f),
    look: "Open the records below and check each spot they name in this flat (ceilings, windows, outlets, sinks) before you leave.",
    ask: `The city has ${f.count} ${n} on file for this unit, the latest in ${formatMonthYear(f.lastDate)}${open}. Which of these were fixed, and can I see the repair paperwork?`,
    facts: f,
    evidence,
    textSource: "template",
  };
}
