import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { compareGolden, currentGolden, formatDiff, isLoss, type Golden } from "../../scripts/golden-check";

describe("compareGolden", () => {
  const base: Golden = { a: { "leaks-mold": ["wvxf-dwi5:1", "wvxf-dwi5:2"], pests: ["erm2-nwe9:9"] } };

  it("reports nothing when stops and evidence are unchanged", () => {
    expect(compareGolden(base, structuredClone(base))).toEqual([]);
  });

  it("reports lost evidence IDs and lost stops as losses (R8.5)", () => {
    const d = compareGolden(base, { a: { "leaks-mold": ["wvxf-dwi5:1"] } });
    expect(d).toEqual([
      { slug: "a", ruleId: "leaks-mold", kind: "evidence-lost", ids: ["wvxf-dwi5:2"] },
      { slug: "a", ruleId: "pests", kind: "stop-lost", ids: ["erm2-nwe9:9"] },
    ]);
    expect(d.every(isLoss)).toBe(true);
    expect(formatDiff(d[0])).toBe("✗ a / leaks-mold: LOST 1 evidence records: wvxf-dwi5:2");
  });

  it("reports new stops and new evidence without counting them as losses", () => {
    const d = compareGolden(base, { a: { ...base.a, "leaks-mold": [...base.a["leaks-mold"], "wvxf-dwi5:3"], "class-c-open": ["wvxf-dwi5:3"] } });
    expect(d.map((x) => x.kind).sort()).toEqual(["evidence-new", "stop-new"]);
    expect(d.some(isLoss)).toBe(false);
  });

  it("treats a missing building as all stops lost", () => {
    expect(compareGolden(base, {}).map((x) => x.kind)).toEqual(["stop-lost", "stop-lost"]);
  });
});

describe("expected.json", () => {
  it("matches the current rules exactly (run `npm run golden -- --update` after a deliberate change)", async () => {
    const expected = JSON.parse(readFileSync("fixtures/golden/expected.json", "utf8")) as Golden;
    const { golden, dropped } = await currentGolden();
    expect(dropped).toEqual([]);
    expect(compareGolden(expected, golden)).toEqual([]);
  });
});
