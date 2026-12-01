import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { runRules } from "@/lib/rules/engine";
import { validateText } from "@/lib/tour/validate";
import { stopViz, vizText } from "@/lib/tour/viz";
import type { StopFacts } from "@/lib/tour/types";
import { evidenceList } from "../arbitraries";

const facts = (f: Partial<StopFacts>): StopFacts => ({
  count: 10,
  openCount: 0,
  firstDate: "2022-01-01",
  lastDate: "2026-01-01",
  heatSeasonCount: 0,
  asOf: "2026-01-01",
  oldestOpenDate: "",
  winterStarts: [],
  ...f,
});

describe("stopViz (R14.3)", () => {
  it("places the oldest open record between the first record and the tour day", () => {
    const v = stopViz(facts({ openCount: 4, oldestOpenDate: "2024-01-01" }));
    expect(v.openPct).toBe(40);
    expect(v.caption).toBe("4 of 10 still open");
    expect(v.oldestOpen).toEqual({ pct: 50, label: "Oldest open: Jan 2024" });
    expect(v.startLabel).toBe("Jan 2022");
  });
  it("has no marker when nothing is open, and never divides by zero", () => {
    expect(stopViz(facts({})).oldestOpen).toBeNull();
    expect(stopViz(facts({ count: 0 })).openPct).toBe(0);
    expect(stopViz(facts({ openCount: 1, oldestOpenDate: "2026-01-01", firstDate: "2026-01-01" })).oldestOpen?.pct).toBe(0);
  });
  it("on any real stop: positions are 0–100 and every number and month-year passes the validator", () => {
    fc.assert(
      fc.property(evidenceList(0, 60), (ev) => {
        for (const stop of runRules(ev)) {
          const v = stopViz(stop.facts);
          expect(v.openPct).toBeGreaterThanOrEqual(0);
          expect(v.openPct).toBeLessThanOrEqual(100);
          expect(v.oldestOpen === null).toBe(stop.facts.openCount === 0);
          if (v.oldestOpen) expect(v.oldestOpen.pct).toBeGreaterThanOrEqual(0);
          if (v.oldestOpen) expect(v.oldestOpen.pct).toBeLessThanOrEqual(100);
          expect(validateText(vizText(v), stop)).toEqual({ ok: true });
        }
      }),
    );
  });
});
