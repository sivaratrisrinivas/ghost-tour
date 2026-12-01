import { describe, expect, it } from "vitest";
import { BASICS, BASICS_HEADING, BASICS_LABEL } from "@/lib/tour/basics";
import { tourHref } from "@/lib/tour/href";
import { validateText } from "@/lib/tour/validate";

const NO_EVIDENCE = { evidence: [], facts: { count: 0, openCount: 0, firstDate: "", lastDate: "", heatSeasonCount: 0, asOf: "2026-12-01", oldestOpenDate: "", winterStarts: [] } };

describe("general basics checklist (R4.6, R5.8)", () => {
  it("uses the required empty-state heading", () => {
    expect(BASICS_HEADING).toBe("No ghosts on record. Still check these basics.");
  });

  it("is labeled as general advice that is not about this building", () => {
    expect(BASICS_LABEL).toMatch(/general/i);
    expect(BASICS_LABEL).toMatch(/not based on this building/i);
  });

  it("passes the stop validator with zero evidence: no numbers, dates or number words", () => {
    for (const b of BASICS) {
      const text = `${b.area}\n${b.check}`;
      expect(text).not.toMatch(/\d/);
      expect(validateText(text, NO_EVIDENCE)).toEqual({ ok: true });
    }
  });

  it("makes no claims about the building's records", () => {
    for (const b of BASICS) expect(b.check).not.toMatch(/record|violation|complaint|the city has|this building/i);
  });
});

describe("tourHref", () => {
  it("encodes the label and keeps BBL and BIN", () => {
    expect(tourHref({ bbl: "2043220025", bin: "2049433", label: "2182 BARNES AVENUE, Bronx" })).toBe(
      "/tour?bbl=2043220025&bin=2049433&label=2182+BARNES+AVENUE%2C+Bronx",
    );
  });
});
