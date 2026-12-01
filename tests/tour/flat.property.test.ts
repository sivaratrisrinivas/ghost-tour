import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { normalizeHpd } from "@/lib/data/hpd-violations";
import { loadFixtureBundle, readFixtureIndex } from "@/lib/data/source";
import { buildFlatStop } from "@/lib/rules/flat";
import { assembleTour } from "@/lib/tour/build-tour";
import { FLAT_NO_MATCH, FLAT_SCOPE, parseApt, sameApt } from "@/lib/tour/flat";
import { validateStop } from "@/lib/tour/validate";
import type { EvidenceRecord } from "@/lib/tour/types";
import { evidenceRecord, junkRecord } from "../arbitraries";

const APTS = ["154", " 154 ", "4b", "4B", "4-B", "1A", "", "  "];

/** Evidence records, some carrying apartments in mixed case and spacing, as real HPD data does. */
const withApt: fc.Arbitrary<EvidenceRecord> = fc
  .tuple(evidenceRecord, fc.constantFrom<string | undefined>(...APTS, undefined))
  .map(([r, apartment]) => (apartment === undefined ? r : { ...r, apartment }));

const records = fc.array(fc.oneof({ arbitrary: withApt, weight: 5 }, { arbitrary: junkRecord, weight: 1 }), { maxLength: 40 });
const query = fc.constantFrom("154", "4B", "4b", " 4b ", "1A", "9Z");

describe("parseApt (R9.6)", () => {
  it("keeps short unit-like input, trimmed", () => {
    expect(parseApt(" 4B ")).toBe("4B");
    expect(parseApt("154")).toBe("154");
    expect(parseApt("PH-2/A")).toBe("PH-2/A");
  });
  it("ignores empty, long or odd input", () => {
    for (const bad of ["", "   ", "1234567890123", "4B'; drop", "<b>", "4\tB"]) expect(parseApt(bad)).toBeNull();
  });
});

describe("normalizeHpd keeps apartment and story (R9.1)", () => {
  it("trims them and omits empty ones", () => {
    const [a, b] = normalizeHpd([
      { violationid: "1", inspectiondate: "2025-01-02T00:00:00.000", violationstatus: "Open", apartment: " 4B ", story: "4" },
      { violationid: "2", inspectiondate: "2025-01-02T00:00:00.000", violationstatus: "Open", apartment: "  ", story: "" },
    ]);
    expect(a).toMatchObject({ apartment: "4B", story: "4" });
    expect(b).not.toHaveProperty("apartment");
    expect(b).not.toHaveProperty("story");
  });
});

describe("buildFlatStop (R9.3, R9.4)", () => {
  it("every record in the This-flat stop is an HPD record with that apartment", () => {
    fc.assert(
      fc.property(records, query, (rs, apt) => {
        const stop = buildFlatStop(rs, apt.trim());
        if (!stop) return;
        expect(stop.evidence.length).toBeGreaterThan(0);
        for (const r of stop.evidence) {
          expect(r.dataset).toBe("wvxf-dwi5");
          expect(sameApt(r.apartment, apt)).toBe(true);
        }
      }),
    );
  });

  it("includes every matching HPD record and passes the validator", () => {
    fc.assert(
      fc.property(fc.uniqueArray(withApt, { selector: (r) => `${r.dataset}:${r.id}`, maxLength: 40 }), query, (rs, apt) => {
        const want = rs.filter((r) => r.dataset === "wvxf-dwi5" && sameApt(r.apartment, apt)).length;
        const stop = buildFlatStop(rs, apt.trim());
        expect(stop?.evidence.length ?? 0).toBe(want);
        if (stop) expect(validateStop(stop)).toEqual({ ok: true });
      }),
    );
  });

  it("never throws on junk", () => {
    fc.assert(fc.property(fc.array(junkRecord), query, (rs, apt) => void buildFlatStop(rs, apt)));
  });
});

describe("assembleTour with a flat (golden: apt 154 at 2182 Barnes Ave, R9.7)", async () => {
  const entry = (await readFixtureIndex()).find((e) => e.slug === "2182-barnes-ave-bronx")!;
  const bundle = await loadFixtureBundle(entry);
  const now = new Date(entry.savedAt);

  it("puts the This-flat stop first, labeled for the unit", () => {
    const tour = assembleTour(entry, bundle, now, () => {}, { apt: "154" });
    expect(tour.stops[0]).toMatchObject({ ruleId: "this-flat", scope: FLAT_SCOPE });
    expect(tour.stops[0].evidence.every((r) => r.apartment === "154")).toBe(true);
    expect(tour.flat).toEqual({ apt: "154", note: null });
    expect(tour.stops.slice(1).map((s) => s.ruleId)).toEqual(assembleTour(entry, bundle, now, () => {}).stops.map((s) => s.ruleId));
  });

  it("says the building stops still apply when no record names the unit (R9.5)", () => {
    const tour = assembleTour(entry, bundle, now, () => {}, { apt: "9Z" });
    expect(tour.stops.some((s) => s.ruleId === "this-flat")).toBe(false);
    expect(tour.flat).toEqual({ apt: "9Z", note: FLAT_NO_MATCH });
    expect(FLAT_NO_MATCH).not.toMatch(/clean/i);
  });

  it("has no flat block when no apartment is given", () => {
    expect(assembleTour(entry, bundle, now, () => {}).flat).toBeNull();
  });
});
