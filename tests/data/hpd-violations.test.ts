import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { fetchHpd, hpdBuildingId, hpdQueryParams, normalizeHpd } from "@/lib/data/hpd-violations";
import { SocrataError, ROW_LIMIT } from "@/lib/data/socrata";

const rows = JSON.parse(readFileSync("fixtures/samples/hpd-2182-barnes.json", "utf8"));
const NOW = new Date("2026-11-30T12:00:00Z");

describe("hpdQueryParams (R2.1, R2.2)", () => {
  it("filters by BBL, 5-year window or still open, newest first", () => {
    const p = hpdQueryParams("2043220025", NOW);
    expect(p.$where).toBe(
      "bbl='2043220025' AND (inspectiondate >= '2021-11-30T00:00:00' OR violationstatus = 'Open')",
    );
    expect(p.$order).toBe("inspectiondate DESC, violationid DESC");
    expect(p.$limit).toBe(String(ROW_LIMIT));
  });

  it("refuses non-digit BBLs (no SoQL injection)", () => {
    expect(() => hpdQueryParams("1' OR '1'='1", NOW)).toThrow();
  });
});

describe("normalizeHpd (R2.3, R2.4)", () => {
  it("maps real rows to evidence records with exact source links", () => {
    const recs = normalizeHpd(rows);
    expect(recs).toHaveLength(rows.length);
    const r = recs[0];
    expect(r).toMatchObject({
      dataset: "wvxf-dwi5",
      id: "19429115",
      date: "2026-11-18",
      status: "Open",
      open: true,
      hpdClass: "A",
      sourceUrl: "https://data.cityofnewyork.us/resource/wvxf-dwi5.json?violationid=19429115",
    });
    // summary is verbatim
    expect(r.summary).toBe(rows[0].novdescription);
  });

  it("drops rows without an ID or with a bad date", () => {
    const recs = normalizeHpd([
      { ...rows[0], violationid: undefined },
      { ...rows[0], violationid: "" },
      { ...rows[0], inspectiondate: "not a date" },
      { ...rows[0], inspectiondate: "2026-02-31T00:00:00.000" },
      { ...rows[0], violationid: 123, inspectiondate: "2024-05-01T00:00:00.000" },
    ]);
    expect(recs.map((r) => r.id)).toEqual(["123"]);
  });

  it("treats non-Open statuses as closed and ignores unknown classes", () => {
    const [r] = normalizeHpd([{ ...rows[0], violationstatus: "Close", class: "Z" }]);
    expect(r.open).toBe(false);
    expect(r.hpdClass).toBeUndefined();
  });

  it("finds the HPD building ID", () => {
    expect(hpdBuildingId(rows)).toBe("47491");
    expect(hpdBuildingId([{}])).toBeNull();
  });
});

describe("fetchHpd", () => {
  afterEach(() => {
    delete process.env.SOCRATA_APP_TOKEN;
  });

  it("sends the app token when set (R2.7) and flags truncation (R2.6)", async () => {
    process.env.SOCRATA_APP_TOKEN = "tok";
    const many = Array.from({ length: ROW_LIMIT }, (_, i) => ({ ...rows[0], violationid: String(i + 1) }));
    const f = vi.fn(async () => new Response(JSON.stringify(many)));
    const res = await fetchHpd("2043220025", NOW, f as unknown as typeof fetch);
    const init = (f.mock.calls[0] as unknown[])[1] as RequestInit;
    expect((init.headers as Record<string, string>)["X-App-Token"]).toBe("tok");
    expect(res.truncated).toBe(true);
    expect(res.records).toHaveLength(ROW_LIMIT);
  });

  it("raises SocrataError on HTTP errors", async () => {
    const f = vi.fn(async () => new Response("{}", { status: 500 }));
    await expect(fetchHpd("2043220025", NOW, f as unknown as typeof fetch)).rejects.toBeInstanceOf(SocrataError);
  });
});
