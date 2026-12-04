import type { NextRequest } from "next/server";
import { GeoSearchError, MIN_QUERY_LENGTH, isInNyc, resolveAddress, reverseGeocode } from "@/lib/data/geosearch";

function unavailable(e: GeoSearchError) {
  console.error("[resolve]", e.message); // never the query or the coordinates (R20.4)
  return Response.json({ candidates: [], error: "geosearch_unavailable" }, { status: 502 });
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  const q = (params.get("q") ?? "").slice(0, 200);
  if (q.trim().length < MIN_QUERY_LENGTH) {
    return Response.json({ candidates: [], error: "too_short" }, { status: 400 });
  }
  try {
    const candidates = await resolveAddress(q);
    return Response.json({ candidates });
  } catch (e) {
    if (e instanceof GeoSearchError) return unavailable(e);
    throw e;
  }
}

/** R20: nearest buildings to the user's location. POST, so the point never appears in a URL or a request log (R20.4). */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ candidates: [], error: "bad_point" }, { status: 400 });
  }
  const { lat, lon } = (body ?? {}) as { lat?: unknown; lon?: unknown };
  if (typeof lat !== "number" || typeof lon !== "number" || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return Response.json({ candidates: [], error: "bad_point" }, { status: 400 });
  }
  if (!isInNyc(lat, lon)) return Response.json({ candidates: [], error: "outside_nyc" }, { status: 422 });
  try {
    const candidates = await reverseGeocode(lat, lon);
    return Response.json({ candidates }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof GeoSearchError) return unavailable(e);
    throw e;
  }
}
