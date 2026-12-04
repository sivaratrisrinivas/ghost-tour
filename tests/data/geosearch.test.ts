import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
  GeoSearchError,
  distanceLabel,
  isInNyc,
  isValidBin,
  parseGeoSearch,
  resolveAddress,
  reverseGeocode,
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

describe("reverse lookup (R20)", () => {
  it("keeps the nearest buildings with their distance, one row per BIN, no placeholder BINs (R20.3)", () => {
    const c = parseGeoSearch(sample("geosearch-reverse-bronx"));
    expect(c[0]).toEqual({ label: "2180 HOLLAND AVENUE, Bronx", borough: "Bronx", bbl: "2043200014", bin: "2049414", distanceM: 16 });
    expect(new Set(c.map((x) => x.bin)).size).toBe(c.length);
    expect(c.some((x) => x.bin === "2000000")).toBe(false);
    expect(c.length).toBeLessThanOrEqual(5);
    // distances come back nearest first
    expect(c.map((x) => x.distanceM)).toEqual([...c.map((x) => x.distanceM)].sort((a, b) => a! - b!));
  });

  it("typed searches carry no distance", () => {
    expect(parseGeoSearch(sample("geosearch-1530-grand-concourse"))[0].distanceM).toBeUndefined();
  });

  it("knows NYC's bounds (R20.4)", () => {
    expect(isInNyc(40.8558, -73.8656)).toBe(true); // Bronx
    expect(isInNyc(40.5795, -74.1502)).toBe(true); // Staten Island
    expect(isInNyc(40.9312, -73.8988)).toBe(false); // Yonkers
    expect(isInNyc(40.7357, -74.1724)).toBe(true); // Newark is inside the box: the distance cap handles it
    expect(isInNyc(51.5, -0.12)).toBe(false);
    for (const [a, b] of [[NaN, -73.9], [40.7, Infinity], ["40.7", -73.9], [null, null]]) expect(isInNyc(a, b)).toBe(false);
  });

  it("rounds the point, calls GeoSearch reverse and never calls out for points outside NYC", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify(sample("geosearch-reverse-bronx"))));
    const c = await reverseGeocode(40.855812345, -73.865612345, f as unknown as typeof fetch);
    const url = String((f.mock.calls[0] as unknown[])[0]);
    expect(url).toContain("/v2/reverse?point.lat=40.85581&point.lon=-73.86561");
    expect(c[0].bin).toBe("2049414");
    const g = vi.fn();
    expect(await reverseGeocode(51.5, -0.12, g as unknown as typeof fetch)).toEqual([]);
    expect(g).not.toHaveBeenCalled();
  });

  it("drops buildings too far away to be the one you're at (New Jersey, the harbour)", async () => {
    const far = { features: [{ properties: { label: "1 FAR STREET, Staten Island, NY, USA", borough: "Staten Island", distance: 3.2, addendum: { pad: { bbl: "5000010001", bin: "5000001" } } } }] };
    const f = vi.fn(async () => new Response(JSON.stringify(far)));
    expect(await reverseGeocode(40.7357, -74.1724, f as unknown as typeof fetch)).toEqual([]);
  });

  it("throws GeoSearchError when reverse lookup fails", async () => {
    const bad = vi.fn(async () => new Response("x", { status: 503 }));
    await expect(reverseGeocode(40.85, -73.86, bad as unknown as typeof fetch)).rejects.toBeInstanceOf(GeoSearchError);
  });
});

describe("distanceLabel", () => {
  it("rounds to 10 m, never claims under 10 m, and says nothing without a distance", () => {
    expect(distanceLabel(16)).toBe("about 20 m away");
    expect(distanceLabel(0)).toBe("about 10 m away");
    expect(distanceLabel(244)).toBe("about 240 m away");
    expect(distanceLabel(undefined)).toBeNull();
    expect(distanceLabel(NaN)).toBeNull();
  });
});
