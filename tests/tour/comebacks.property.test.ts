import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { loadFixtureBundle, readFixtureIndex } from "@/lib/data/source";
import { runRules } from "@/lib/rules/engine";
import { assembleTour } from "@/lib/tour/build-tour";
import { BROKER_LINES, NO_RECORD_REPLY, buildComebacks } from "@/lib/tour/comebacks";
import { formatMonthYear } from "@/lib/tour/facts";
import type { Stop } from "@/lib/tour/types";
import { evidenceList } from "../arbitraries";

const NUMBER_WORDS = /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|dozens?|several|once|twice|first|second|third)\b/i;

/** Rebuilt here from the evidence, independent of validate.ts. */
function allowedFor(stop: Stop) {
  const nums = new Set<string>([stop.evidence.length, stop.evidence.filter((r) => r.open).length].map(String));
  for (const r of stop.evidence) nums.add(r.date.slice(0, 4)).add(r.id);
  nums.add(String(stop.facts.winterStarts.length));
  for (const y of stop.facts.winterStarts) {
    // Each winter must really have a record dated inside it.
    expect(stop.evidence.some((r) => r.date >= `${y}-10-01` && r.date <= `${y + 1}-05-31`)).toBe(true);
    nums.add(String(y)).add(String(y + 1));
  }
  const months = new Set(stop.evidence.map((r) => formatMonthYear(r.date)));
  return { nums, months };
}

describe("buildComebacks (R11)", () => {
  it("every number and date in a reply is in the target stop's evidence; replies are questions with no number words", () => {
    fc.assert(
      fc.property(evidenceList(0, 60), (ev) => {
        const stops = runRules(ev);
        const cbs = buildComebacks(stops);
        expect(cbs.map((c) => c.id)).toEqual(BROKER_LINES.map((l) => l.id));
        for (const c of cbs) {
          expect(NUMBER_WORDS.test(c.reply)).toBe(false);
          if (c.ruleId === null) {
            expect(c.reply).toBe(NO_RECORD_REPLY);
            continue;
          }
          const stop = stops.find((s) => s.ruleId === c.ruleId)!;
          const { nums, months } = allowedFor(stop);
          for (const [d] of c.reply.matchAll(/\d+/g)) expect(nums.has(d)).toBe(true);
          for (const [my] of c.reply.matchAll(/[A-Z][a-z]{2} \d{4}/g)) expect(months.has(my)).toBe(true);
          expect(c.reply.trim().endsWith("?")).toBe(true);
          expect(stop.evidence.some((r) => r.sourceUrl === c.proof?.url)).toBe(true);
        }
      }),
    );
  });

  it("falls back for every line when there are no stops (R11.4)", () => {
    for (const c of buildComebacks([])) expect(c).toMatchObject({ reply: NO_RECORD_REPLY, ruleId: null, proof: null });
  });

  it("falls back when a reply would fail validation", () => {
    const [stop] = runRules(
      [{ dataset: "wvxf-dwi5", id: "7", date: "2025-01-02", status: "Open", open: true, summary: "ABATE THE NUISANCE CONSISTING OF ROACHES", sourceUrl: "https://data.cityofnewyork.us/resource/wvxf-dwi5.json?violationid=7" }],
      undefined,
      "2025-02-01",
    );
    const tampered = { ...stop, facts: { ...stop.facts, count: 99 } };
    const dust = buildComebacks([tampered]).find((c) => c.id === "just-dust")!;
    expect(dust.reply).toBe(NO_RECORD_REPLY);
  });

  it("targets the right stops on the demo building", async () => {
    const entry = (await readFixtureIndex()).find((e) => e.slug === "2182-barnes-ave-bronx")!;
    const tour = assembleTour(entry, await loadFixtureBundle(entry), new Date(entry.savedAt), () => {});
    const by = Object.fromEntries(tour.comebacks.map((c) => [c.id, c.ruleId]));
    expect(by).toEqual({
      fixed: "leaks-mold",
      "old-buildings": tour.stops[0].ruleId,
      "never-heat": "heat-hot-water",
      "just-dust": "pests",
      "landlord-great": "class-c-open",
    });
  });

  it("answers the old-buildings line from a building stop even when a flat stop is first", async () => {
    const entry = (await readFixtureIndex()).find((e) => e.slug === "2182-barnes-ave-bronx")!;
    const tour = assembleTour(entry, await loadFixtureBundle(entry), new Date(entry.savedAt), () => {}, { apt: "154" });
    expect(tour.stops[0].ruleId).toBe("this-flat");
    expect(tour.comebacks.find((c) => c.id === "old-buildings")?.ruleId).toBe(tour.stops[1].ruleId);
  });

  it("uses the fallback for the heat line on a building with no heat stop", async () => {
    const entry = (await readFixtureIndex()).find((e) => e.slug === "1530-grand-concourse-bronx")!;
    const tour = assembleTour(entry, await loadFixtureBundle(entry), new Date(entry.savedAt), () => {});
    expect(tour.comebacks.every((c) => c.reply === NO_RECORD_REPLY)).toBe(true);
  });
});
