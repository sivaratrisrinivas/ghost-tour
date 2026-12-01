import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { EVIDENCE_PREVIEW, evidencePage, evidencePreview, parsePage } from "@/lib/tour/evidence-pages";
import { evidenceList } from "../arbitraries";

describe("evidencePreview", () => {
  it("shows at most the preview size, newest first as given, and flags the rest", () => {
    fc.assert(
      fc.property(evidenceList(0, 40), (ev) => {
        const p = evidencePreview(ev);
        expect(p.shown).toEqual(ev.slice(0, EVIDENCE_PREVIEW));
        expect(p.total).toBe(ev.length);
        expect(p.more).toBe(ev.length > EVIDENCE_PREVIEW);
      }),
    );
  });
});

describe("evidencePage", () => {
  it("pages cover every record exactly once, in order", () => {
    fc.assert(
      fc.property(evidenceList(0, 40), fc.integer({ min: 1, max: 15 }), (ev, size) => {
        const first = evidencePage(ev, 1, size);
        const all = [];
        for (let p = 1; p <= first.pages; p++) all.push(...evidencePage(ev, p, size).items);
        expect(all).toEqual(ev);
      }),
    );
  });

  it("clamps out-of-range pages and keeps from/to consistent", () => {
    fc.assert(
      fc.property(evidenceList(0, 40), fc.integer({ min: -5, max: 50 }), (ev, req) => {
        const pg = evidencePage(ev, req, 7);
        expect(pg.page).toBeGreaterThanOrEqual(1);
        expect(pg.page).toBeLessThanOrEqual(pg.pages);
        expect(pg.to - pg.from + (pg.items.length ? 1 : 0)).toBe(pg.items.length);
      }),
    );
  });

  it("writes the range line from the evidence count", () => {
    fc.assert(
      fc.property(evidenceList(25, 25), (ev) => {
        expect(evidencePage(ev, 2, 10).rangeLine).toBe("Records 11–20 of 25");
        expect(evidencePage(ev, 9, 10).rangeLine).toBe("Records 21–25 of 25");
      }),
    );
    expect(evidencePage([], 1).rangeLine).toBe("0 records");
  });
});

describe("parsePage", () => {
  it("accepts positive integers only", () => {
    expect(parsePage("3")).toBe(3);
    for (const bad of ["", "0", "-1", "1.5", "abc", "1e3", "01"]) expect(parsePage(bad)).toBe(1);
  });
});
