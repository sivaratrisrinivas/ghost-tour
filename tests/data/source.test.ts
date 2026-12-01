import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { NoFixtureError, loadRecords, readFixtureIndex } from "@/lib/data/source";

const BARNES = { bbl: "2043220025", bin: "2049433", label: "2182 BARNES AVENUE, Bronx" };
const UNKNOWN = { bbl: "1000010001", bin: "1000001", label: "nowhere" };
const hpdRows = JSON.parse(readFileSync("fixtures/samples/hpd-2182-barnes.json", "utf8"));

afterEach(() => vi.restoreAllMocks());

describe("golden set", () => {
  it("has 3-5 buildings, each with raw responses and metadata", async () => {
    const index = await readFixtureIndex();
    expect(index.length).toBeGreaterThanOrEqual(3);
    expect(index.length).toBeLessThanOrEqual(5);
    for (const e of index) {
      for (const f of ["geosearch", "wvxf-dwi5", "erm2-nwe9", "eabe-havv", "meta"]) {
        expect(() => readFileSync(`fixtures/golden/${e.slug}/${f}.json`)).not.toThrow();
      }
    }
  });
});

describe("loadRecords, fixtures mode (R2.8)", () => {
  it("serves saved records with no network calls", async () => {
    const net = vi.spyOn(globalThis, "fetch");
    const b = await loadRecords(BARNES, { mode: "fixtures" });
    expect(net).not.toHaveBeenCalled();
    expect(b.origin).toBe("fixture");
    expect(b.savedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(b.records.length).toBeGreaterThan(100);
    expect(b.datasets.every((d) => d.ok && d.updatedAt)).toBe(true);
    expect(b.hpdBuildingId).toBe("47491");
  });

  it("throws NoFixtureError for buildings outside the golden set", async () => {
    await expect(loadRecords(UNKNOWN, { mode: "fixtures" })).rejects.toBeInstanceOf(NoFixtureError);
  });
});

describe("loadRecords, live mode", () => {
  const router = (fail311: boolean) =>
    vi.fn(async (url: string | URL | Request) => {
      const u = String(url);
      if (u.includes("/api/views/")) return new Response(JSON.stringify({ rowsUpdatedAt: 1796054476 }));
      if (u.includes("erm2-nwe9") && fail311) return new Response("down", { status: 503 });
      if (u.includes("wvxf-dwi5")) return new Response(JSON.stringify(hpdRows));
      return new Response("[]");
    });

  it("returns live records and per-dataset freshness when all succeed", async () => {
    const b = await loadRecords(UNKNOWN, { mode: "live", fetchImpl: router(false) as unknown as typeof fetch });
    expect(b.origin).toBe("live");
    expect(b.datasets.map((d) => [d.dataset, d.ok, d.updatedAt])).toEqual([
      ["wvxf-dwi5", true, "2026-11-30T16:01:16.000Z"],
      ["erm2-nwe9", true, "2026-11-30T16:01:16.000Z"],
      ["eabe-havv", true, "2026-11-30T16:01:16.000Z"],
    ]);
  });

  it("keeps the other datasets when one fails and there is no fixture (R2.5)", async () => {
    const b = await loadRecords(UNKNOWN, { mode: "live", fetchImpl: router(true) as unknown as typeof fetch });
    expect(b.origin).toBe("live");
    expect(b.records.length).toBe(hpdRows.length);
    expect(b.datasets.find((d) => d.dataset === "erm2-nwe9")).toMatchObject({ ok: false, error: "could not be loaded" });
  });

  it("falls back to the saved fixture when a live call fails (R2.9)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const b = await loadRecords(BARNES, { mode: "live", fetchImpl: router(true) as unknown as typeof fetch });
    expect(b.origin).toBe("fixture");
    expect(b.savedAt).toBeDefined();
  });
});
