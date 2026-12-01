import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { runRules } from "@/lib/rules/engine";
import { RULES } from "@/lib/rules/rules";
import { computeFacts, formatMonthYear } from "@/lib/tour/facts";
import { validateStop } from "@/lib/tour/validate";
import type { EvidenceRecord } from "@/lib/tour/types";
import { evidenceList, junkRecord } from "../arbitraries";

const mixed = fc.array(fc.oneof({ weight: 3, arbitrary: junkRecord }, { weight: 1, arbitrary: fc.constant(null) }), {
  maxLength: 40,
}) as fc.Arbitrary<unknown[]>;

describe("rule engine properties", () => {
  it("P1: never throws on any input, including malformed records", () => {
    fc.assert(fc.property(mixed, (xs) => Array.isArray(runRules(xs))));
  });

  it("P2: every stop has evidence and passes validateStop", () => {
    fc.assert(
      fc.property(fc.tuple(evidenceList(0, 60), mixed), ([good, junk]) => {
        for (const s of runRules([...good, ...junk])) {
          if (s.evidence.length < 1) return false;
          const v = validateStop(s);
          if (!v.ok) throw new Error(`${s.ruleId}: ${v.reason}`);
        }
        return true;
      }),
    );
  });

  it("P3: every digit run and month-year in stop text comes from that stop's evidence", () => {
    // Independent of validate.ts: rebuild the allowed set straight from the evidence.
    fc.assert(
      fc.property(evidenceList(1, 60), (ev) => {
        for (const s of runRules(ev)) {
          const f = computeFacts(s.evidence);
          const allowed = new Set([f.count, f.openCount, f.heatSeasonCount].map(String));
          for (const r of s.evidence) allowed.add(r.date.slice(0, 4)).add(r.id);
          // R10: recent winters with a record, rebuilt here from the dates and the tour day.
          const y = Number(s.facts.asOf.slice(0, 4));
          const m = Number(s.facts.asOf.slice(5, 7));
          const latest = m >= 10 ? y : y - 1;
          const winters = new Set<number>();
          for (const r of s.evidence) {
            const ry = Number(r.date.slice(0, 4));
            const rm = Number(r.date.slice(5, 7));
            const start = rm >= 10 ? ry : rm <= 5 ? ry - 1 : null;
            if (start !== null && start >= latest - 2 && start <= latest && r.date <= s.facts.asOf) winters.add(start);
          }
          allowed.add(String(winters.size));
          for (const w of winters) allowed.add(String(w)).add(String(w + 1));
          const months = new Set(s.evidence.map((r) => formatMonthYear(r.date)));
          const txt = [s.factsLine, s.look, s.ask].join("\n");
          for (const [d] of txt.matchAll(/\d+/g)) if (!allowed.has(d)) return false;
          for (const [my] of txt.matchAll(/[A-Z][a-z]{2} \d{4}/g)) if (!months.has(my)) return false;
        }
        return true;
      }),
    );
  });

  it("P5: same records in any order give the same stops", () => {
    fc.assert(
      fc.property(
        fc.tuple(evidenceList(0, 40), mixed).chain(([good, junk]) => {
          const xs = [...good, ...junk];
          return fc.tuple(fc.constant(xs), fc.shuffledSubarray(xs, { minLength: xs.length, maxLength: xs.length }));
        }),
        ([xs, shuffled]) => {
          expect(runRules(shuffled)).toEqual(runRules(xs));
        },
      ),
    );
  });

  it("P6: a rule with no matching records produces no stop", () => {
    fc.assert(
      fc.property(evidenceList(0, 40), (ev) => {
        const ids = new Set(runRules(ev).map((s) => s.ruleId));
        return RULES.every((rule) => ids.has(rule.id) === ev.some((r: EvidenceRecord) => rule.matches(r)));
      }),
    );
  });

  it("stop evidence is exactly the matched records, newest first", () => {
    fc.assert(
      fc.property(evidenceList(0, 40), (ev) => {
        for (const s of runRules(ev)) {
          const rule = RULES.find((r) => r.id === s.ruleId)!;
          if (s.evidence.length !== ev.filter((r) => rule.matches(r)).length) return false;
          for (let i = 1; i < s.evidence.length; i++) if (s.evidence[i - 1].date < s.evidence[i].date) return false;
        }
        return true;
      }),
    );
  });
});
