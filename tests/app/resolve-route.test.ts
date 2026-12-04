import { describe, expect, it } from "vitest";
import { POST } from "@/app/api/resolve/route";

const post = (body: unknown) =>
  POST(new Request("http://x/api/resolve", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));

describe("POST /api/resolve (R20.4)", () => {
  it("rejects missing, non-numeric and impossible points without calling GeoSearch", async () => {
    for (const b of ["not json", {}, { lat: "40.8", lon: -73.9 }, { lat: 91, lon: 0 }, { lat: null, lon: null }]) {
      const r = await post(b);
      expect(r.status).toBe(400);
      expect(await r.json()).toEqual({ candidates: [], error: "bad_point" });
    }
  });

  it("refuses points outside NYC", async () => {
    const r = await post({ lat: 51.5, lon: -0.12 });
    expect(r.status).toBe(422);
    expect((await r.json()).error).toBe("outside_nyc");
  });
});
