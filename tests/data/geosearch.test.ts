import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
  GeoSearchError,
  isValidBin,
  parseGeoSearch,
  resolveAddress,
} from "@/lib/data/geosearch";

const sample = (name: string) =>
  JSON.parse(readFileSync(`fixtures/samples/${name}.json`, "utf8"));

describe("parseGeoSearch", () => {
  it("returns one candidate per building, with BBL and BIN (R1.1)", () => {
    const c = parseGeoSearch(sample("geosearch-1530-grand-concourse"));
    expect(c[0]).toEqual({
      label: "1530 GRAND CONCOURSE, Bronx",
      borough: "Bronx",
      bbl: "2028210011",
      bin: "2007851",
    });
    // four aliases of BIN 2007851 collapse into one
    expect(c.filter((x) => x.bin === "2007851")).toHaveLength(1);
    expect(c.length).toBeLessThanOrEqual(5);
  });

  it("returns [] when nothing matched (R1.3)", () => {
    expect(parseGeoSearch(sample("geosearch-no-match"))).toEqual([]);
  });

  it("drops candidates without BBL or BIN, or with placeholder BINs (R1.4)", () => {
    const json = {
      features: [
        { properties: { label: "A, NY, USA", borough: "Queens", addendum: {} } },
        { properties: { label: "B", addendum: { pad: { bbl: "4000010001" } } } },
        { properties: { label: "C", addendum: { pad: { bbl: "4000010001", bin: "4000000" } } } },
        { properties: { label: "D", addendum: { pad: { bbl: "abc", bin: "4000001" } } } },
        { properties: { label: "E", addendum: { pad: { bbl: "4000010001", bin: "4000001" } } } },
      ],
    };
    expect(parseGeoSearch(json).map((c) => c.label)).toEqual(["E"]);
  });

  it("never throws on junk input", () => {
    for (const j of [null, undefined, 1, "x", {}, { features: "x" }, { features: [null, 1, {}] }]) {
      expect(parseGeoSearch(j)).toEqual([]);
    }
  });

  it("validates BINs", () => {
    expect(isValidBin("2007851")).toBe(true);
    expect(isValidBin("2000000")).toBe(false);
    expect(isValidBin("20078511")).toBe(false);
  });
});

describe("resolveAddress", () => {
  it("skips the network for short queries", async () => {
    const f = vi.fn();
    expect(await resolveAddress("ab", f as unknown as typeof fetch)).toEqual([]);
    expect(f).not.toHaveBeenCalled();
  });

  it("encodes the query and parses the response", async () => {
    const f = vi.fn(async () =>
      new Response(JSON.stringify(sample("geosearch-1530-grand-concourse"))),
    );
    const c = await resolveAddress("1530 Grand Concourse & co", f as unknown as typeof fetch);
    expect(String((f.mock.calls[0] as unknown[])[0])).toContain("text=1530%20Grand%20Concourse%20%26%20co");
    expect(c[0].bin).toBe("2007851");
  });

  it("throws GeoSearchError on HTTP errors and network failures (R1.5)", async () => {
    const bad = vi.fn(async () => new Response("x", { status: 503 }));
    await expect(resolveAddress("1530 grand", bad as unknown as typeof fetch)).rejects.toBeInstanceOf(GeoSearchError);
    const down = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(resolveAddress("1530 grand", down as unknown as typeof fetch)).rejects.toBeInstanceOf(GeoSearchError);
  });
});
