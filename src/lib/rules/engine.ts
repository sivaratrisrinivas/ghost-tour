/**
 * Rule engine: evidence records -> candidate stops (design.md §4). Pure, no I/O.
 * Stops are not validated here; buildTour validates, drops and logs (R4.4), and the property
 * tests check that everything this returns passes the validator.
 */
import { RULES, type Rule } from "@/lib/rules/rules";
import { computeFacts, renderFactsLine, sortEvidence, todayIso } from "@/lib/tour/facts";
import { recordProblem } from "@/lib/tour/validate";
import { DATASETS, type EvidenceRecord, type Severity, type Stop } from "@/lib/tour/types";

const SEVERITY_RANK: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

/** A record the engine can trust: traceable (R4.2) and with fields of the right type (R3.8). */
export function usable(r: unknown): r is EvidenceRecord {
  if (recordProblem(r)) return false;
  const x = r as Record<string, unknown>;
  return (
    typeof x.dataset === "string" &&
    Object.hasOwn(DATASETS, x.dataset) &&
    typeof x.open === "boolean" &&
    typeof x.status === "string" &&
    typeof x.summary === "string"
  );
}

/** One copy per dataset + ID. If inputs disagree, keep a canonical one so output doesn't depend on order (R3.9). */
export function dedupe(records: EvidenceRecord[]): EvidenceRecord[] {
  const byKey = new Map<string, { r: EvidenceRecord; json: string }>();
  for (const r of records) {
    const key = `${r.dataset}:${r.id}`;
    const json = JSON.stringify(r);
    const seen = byKey.get(key);
    if (!seen || json < seen.json) byKey.set(key, { r, json });
  }
  return [...byKey.values()].map((v) => v.r);
}

function safeMatch(rule: Rule, r: EvidenceRecord): boolean {
  try {
    return rule.matches(r) === true;
  } catch {
    return false; // R3.8: skip the record for this rule
  }
}

function buildStop(rule: Rule, matched: EvidenceRecord[], asOf: string): Stop {
  const evidence = sortEvidence(matched);
  const facts = computeFacts(evidence, asOf);
  return {
    ruleId: rule.id,
    area: rule.area,
    icon: rule.icon,
    severity: rule.severity(facts, evidence),
    factsLine: renderFactsLine(facts),
    look: rule.look(facts),
    ask: rule.ask(facts),
    facts,
    evidence,
    textSource: "template",
  };
}

export function runRules(records: readonly unknown[], rules: readonly Rule[] = RULES, asOf: string = todayIso()): Stop[] {
  const input = Array.isArray(records) ? records : [];
  const clean = dedupe(input.filter(usable));
  const stops: { stop: Stop; order: number }[] = [];
  rules.forEach((rule, order) => {
    const matched = clean.filter((r) => safeMatch(rule, r));
    if (matched.length === 0) return; // R3.4
    stops.push({ stop: buildStop(rule, matched, asOf), order });
  });
  // R3.7: severity, then record count, then rule order
  stops.sort(
    (a, b) =>
      SEVERITY_RANK[a.stop.severity] - SEVERITY_RANK[b.stop.severity] ||
      b.stop.facts.count - a.stop.facts.count ||
      a.order - b.order,
  );
  return stops.map((s) => s.stop);
}
