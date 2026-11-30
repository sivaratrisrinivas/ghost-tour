import { describe, it } from "vitest";
import fc from "fast-check";
import { computeFacts, formatMonthYear, renderFactsLine, sortEvidence } from "@/lib/tour/facts";
import { allowedNumbers, validateStop } from "@/lib/tour/validate";
import type { Stop } from "@/lib/tour/types";
import { evidenceList } from "../arbitraries";

function templateStop(evidence: Stop["evidence"]): Stop {
  const facts = computeFacts(evidence);
  return {
    ruleId: "leaks-mold",
    area: "Bathroom & ceilings",
    icon: "drop",
    severity: "medium",
    factsLine: renderFactsLine(facts),
    look: "Look up at the ceilings.",
    ask: `The city has ${facts.count} records here, the latest in ${formatMonthYear(facts.lastDate)}. What was fixed?`,
    facts,
    evidence: sortEvidence(evidence),
    textSource: "template",
  };
}

describe("facts and validator properties", () => {
  it("P4: facts always agree with evidence", () => {
    fc.assert(
      fc.property(evidenceList(1), (ev) => {
        const f = computeFacts(ev);
        const dates = ev.map((r) => r.date).sort();
        return (
          f.count === ev.length &&
          f.openCount === ev.filter((r) => r.open).length &&
          f.firstDate === dates[0] &&
          f.lastDate === dates[dates.length - 1] &&
          f.heatSeasonCount <= f.count
        );
      }),
    );
  });

  it("template-built stops always validate", () => {
    fc.assert(fc.property(evidenceList(1), (ev) => validateStop(templateStop(ev)).ok));
  });

  it("P7: inserting any number not derived from evidence makes the stop fail", () => {
    fc.assert(
      fc.property(
        evidenceList(1),
        fc.integer({ min: 0, max: 99_999_999 }),
        fc.constantFrom<"look" | "ask" | "factsLine">("look", "ask", "factsLine"),
        (ev, n, field) => {
          const s = templateStop(ev);
          fc.pre(!allowedNumbers(s).has(String(n)));
          const bad = { ...s, [field]: `${s[field]} About ${n} more.` };
          return validateStop(bad).ok === false;
        },
      ),
    );
  });

  it("P7b: an empty evidence list always fails", () => {
    fc.assert(
      fc.property(evidenceList(1), (ev) => validateStop({ ...templateStop(ev), evidence: [] }).ok === false),
    );
  });
});
