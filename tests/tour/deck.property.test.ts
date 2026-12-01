import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { loadFixtureBundle, readFixtureIndex } from "@/lib/data/source";
import { assembleTour } from "@/lib/tour/build-tour";
import { comebacksFor, looseComebacks } from "@/lib/tour/comebacks";
import { END, prevStop } from "@/lib/tour/progress";

const IDS = ["this-flat", "class-c-open", "leaks-mold", "heat-hot-water", "pests", "electrical-fire-gas"];
const order = fc.uniqueArray(fc.constantFrom(...IDS), { maxLength: 6 });

describe("prevStop (R17.1 Back)", () => {
  it("steps back one card in tour order, and from the closing card to the last stop", () => {
    const o = ["a", "b", "c"];
    expect(prevStop(o, "c")).toBe("b");
    expect(prevStop(o, "a")).toBeNull();
    expect(prevStop(o, END)).toBe("c");
    expect(prevStop(o, null)).toBe("c");
    expect(prevStop([], END)).toBeNull();
  });
  it("always returns a stop on the tour or null", () => {
    fc.assert(
      fc.property(order, fc.option(fc.constantFrom(...IDS, END, "gone")), (o, cur) => {
        const p = prevStop(o, cur);
        if (p !== null) expect(o).toContain(p);
      }),
    );
  });
});

describe("comebacks per card (R17.2)", () => {
  it("every comeback lands on exactly one card: its stop's, or the closing card", async () => {
    for (const entry of await readFixtureIndex()) {
      for (const apt of [null, "154"]) {
        const tour = assembleTour(entry, await loadFixtureBundle(entry), new Date(entry.savedAt), () => {}, { apt });
        const placed = [...tour.stops.flatMap((s) => comebacksFor(tour.comebacks, s.ruleId)), ...looseComebacks(tour.comebacks, tour.stops)];
        expect(placed.map((c) => c.id).sort()).toEqual(tour.comebacks.map((c) => c.id).sort());
        for (const s of tour.stops) for (const c of comebacksFor(tour.comebacks, s.ruleId)) expect(c.ruleId).toBe(s.ruleId);
      }
    }
  });
});
