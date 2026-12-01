import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { dobCategoryLabel } from "@/lib/data/dob-categories";
import { dobQueryParams, fetchDob, normalizeDob, parseDobDate } from "@/lib/data/dob-complaints";
import { SocrataError } from "@/lib/data/socrata";

const rows = JSON.parse(readFileSync("fixtures/golden/2182-barnes-ave-bronx/eabe-havv.json", "utf8"));
const NOW = new Date("2026-11-30T12:00:00Z");

describe("parseDobDate", () => {
  it("turns MM/DD/YYYY into an ISO day", () => {
    expect(parseDobDate("11/13/2026")).toBe("2026-11-13");
    expect(parseDobDate("02/29/2024")).toBe("2024-02-29");
  });
  it("rejects impossible or differently shaped dates", () => {
    for (const v of ["02/30/2024", "13/01/2024", "2024-01-15", "1/5/2024", "", "11/13/2026 00:00"]) {
      expect(parseDobDate(v)).toBeNull();
    }
  });
});

describe("dobQueryParams (R2.1, R2.2)", () => {
  it("queries by BIN and narrows to the years in the 5-year window", () => {
    expect(dobQueryParams("2049433", NOW).$where).toBe(
      "bin='2049433' AND (date_entered like '%/2021' OR date_entered like '%/2022' OR date_entered like '%/2023' OR date_entered like '%/2024' OR date_entered like '%/2025' OR date_entered like '%/2026')",
    );
  });
  it("refuses bad BINs", () => {
    expect(() => dobQueryParams("204943", NOW)).toThrow();
    expect(() => dobQueryParams("2049433' OR '1'='1", NOW)).toThrow();
  });
});

describe("normalizeDob (R2.2, R2.3, R2.4)", () => {
  it("maps a real row with the official category label and a per-record link", () => {
    expect(normalizeDob(rows, NOW)[0]).toEqual({
      dataset: "eabe-havv",
      id: "2454201",
      date: "2026-11-13",
      status: "ACTIVE",
      open: true,
      summary: "Elevator: Single Device on Property/No Alternate Service",
      sourceUrl: "https://data.cityofnewyork.us/resource/eabe-havv.json?complaint_number=2454201",
      dobCategory: "6S",
    });
  });

  it("drops records older than 5 years before now", () => {
    const recs = normalizeDob(rows, NOW);
    expect(recs.length).toBeGreaterThan(0);
    expect(recs.length).toBeLessThan(rows.length);
    expect(recs.every((r) => r.date >= "2021-11-30")).toBe(true);
    expect(normalizeDob([{ ...rows[0], date_entered: "11/29/2021" }], NOW)).toEqual([]);
    expect(normalizeDob([{ ...rows[0], date_entered: "11/30/2021" }], NOW)).toHaveLength(1);
  });

  it("sorts newest first, since the API orders by complaint number", () => {
    const dates = normalizeDob(rows, NOW).map((r) => r.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("marks only ACTIVE complaints as open", () => {
    const open = (status: string) => normalizeDob([{ ...rows[0], status }], NOW)[0].open;
    expect(open("ACTIVE")).toBe(true);
    expect(open("CLOSED")).toBe(false);
  });

  it("drops rows without a complaint number or with a bad date, and keeps a row with no category", () => {
    const recs = normalizeDob(
      [
        { ...rows[0], complaint_number: null },
        { ...rows[0], date_entered: "2026-11-13" },
        { ...rows[0], complaint_category: undefined },
      ],
      NOW,
    );
    expect(recs).toHaveLength(1);
    expect(recs[0].summary).toBe("");
    expect(recs[0].dobCategory).toBeUndefined();
  });
});

describe("dobCategoryLabel", () => {
  it("uses the official label (reading zero-padded \"05\" as \"5\"), or names the code when the PDF table doesn't list it", () => {
    expect(dobCategoryLabel("94")).toBe("Plumbing: Defective/Leaking/Not Maintained");
    expect(dobCategoryLabel("05")).toBe("Permit None (Building/PA/Demo etc.)");
    expect(dobCategoryLabel("01")).toBe("ACCIDENT Construction/Plumbing");
    expect(dobCategoryLabel("02")).toBe("Category 02"); // left out of the table: label incomplete in the PDF
    expect(dobCategoryLabel("00")).toBe("Category 00");
    expect(dobCategoryLabel("ZZ")).toBe("Category ZZ");
  });
});

describe("fetchDob", () => {
  it("returns records and surfaces API errors", async () => {
    const ok = vi.fn(async () => new Response(JSON.stringify(rows)));
    const res = await fetchDob("2049433", NOW, ok as unknown as typeof fetch);
    expect(res.rowCount).toBe(rows.length);
    expect(res.truncated).toBe(false);
    const bad = vi.fn(async () => new Response("down", { status: 503 }));
    await expect(fetchDob("2049433", NOW, bad as unknown as typeof fetch)).rejects.toBeInstanceOf(SocrataError);
  });
});
