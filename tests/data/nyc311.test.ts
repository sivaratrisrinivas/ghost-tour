import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { fetch311, normalize311, nyc311QueryParams } from "@/lib/data/nyc311";
import { SocrataError } from "@/lib/data/socrata";

const rows = JSON.parse(readFileSync("fixtures/samples/311-2182-barnes.json", "utf8"));
const NOW = new Date("2026-11-30T12:00:00Z");

describe("nyc311QueryParams (R2.1, R2.2)", () => {
  it("filters by BBL, HPD/DOHMH agencies and the last 5 years", () => {
    expect(nyc311QueryParams("2043220025", NOW).$where).toBe(
      "bbl='2043220025' AND agency in('HPD','DOHMH') AND created_date >= '2021-11-30T00:00:00'",
    );
  });
  it("refuses bad BBLs", () => {
    expect(() => nyc311QueryParams("204322002", NOW)).toThrow();
  });
});

describe("normalize311 (R2.3, R2.4)", () => {
  it("maps real rows with verbatim type and descriptor", () => {
    const recs = normalize311(rows);
    expect(recs).toHaveLength(rows.length);
    expect(recs[0]).toEqual({
      dataset: "erm2-nwe9",
      id: "71124883",
      date: "2026-11-14",
      status: "Closed",
      open: false,
      summary: "HEAT/HOT WATER — APARTMENT ONLY",
      sourceUrl: "https://data.cityofnewyork.us/resource/erm2-nwe9.json?unique_key=71124883",
      complaintType: "HEAT/HOT WATER",
      descriptor: "APARTMENT ONLY",
    });
  });

  it("marks unresolved statuses as open", () => {
    const st = (status: string) => normalize311([{ ...rows[0], status }])[0].open;
    expect(st("Open")).toBe(true);
    expect(st("In Progress")).toBe(true);
    expect(st("Closed")).toBe(false);
    expect(st("Unspecified")).toBe(false);
  });

  it("drops rows without unique_key or with a bad date", () => {
    expect(
      normalize311([
        { ...rows[0], unique_key: null },
        { ...rows[0], created_date: "" },
        { ...rows[0], complaint_type: undefined, descriptor: undefined },
      ]).map((r) => r.summary),
    ).toEqual([""]);
  });
});

describe("fetch311", () => {
  it("returns records and surfaces API errors", async () => {
    const ok = vi.fn(async () => new Response(JSON.stringify(rows)));
    expect((await fetch311("2043220025", NOW, ok as unknown as typeof fetch)).records).toHaveLength(rows.length);
    const bad = vi.fn(async () => new Response(JSON.stringify({ error: true }), { status: 200 }));
    await expect(fetch311("2043220025", NOW, bad as unknown as typeof fetch)).rejects.toBeInstanceOf(SocrataError);
  });
});
