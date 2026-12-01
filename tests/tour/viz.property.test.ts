import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { runRules } from "@/lib/rules/engine";
import { stopViz } from "@/lib/tour/viz";
import { evidenceList } from "../arbitraries";

describe("stopViz (R14.3)", () => {
  it("is the open share of the stop's records, 0–100, and never divides by zero", () => {
    const base = { firstDate: "2022-01-01", lastDate: "2026-01-01", heatSeasonCount: 0, asOf: "2026-01-01", oldestOpenDate: "", winterStarts: [] };
    expect(stopViz({ ...base, count: 10, openCount: 4 }).openPct).toBe(40);
    expect(stopViz({ ...base, count: 0, openCount: 0 }).openPct).toBe(0);
  });
  it("on any real stop: 0 only when nothing is open, 100 only when everything is", () => {
    fc.assert(
      fc.property(evidenceList(0, 60), (ev) => {
        for (const stop of runRules(ev)) {
          const { openPct } = stopViz(stop.facts);
          expect(openPct).toBeGreaterThanOrEqual(0);
          expect(openPct).toBeLessThanOrEqual(100);
          if (stop.facts.openCount === 0) expect(openPct).toBe(0);
          if (stop.facts.openCount === stop.facts.count) expect(openPct).toBe(100);
        }
      }),
    );
  });
});
