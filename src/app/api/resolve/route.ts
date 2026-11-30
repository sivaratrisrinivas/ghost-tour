import type { NextRequest } from "next/server";
import { GeoSearchError, MIN_QUERY_LENGTH, resolveAddress } from "@/lib/data/geosearch";

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 200);
  if (q.trim().length < MIN_QUERY_LENGTH) {
    return Response.json({ candidates: [], error: "too_short" }, { status: 400 });
  }
  try {
    const candidates = await resolveAddress(q);
    return Response.json({ candidates });
  } catch (e) {
    if (e instanceof GeoSearchError) {
      console.error("[resolve]", e.message);
      return Response.json({ candidates: [], error: "geosearch_unavailable" }, { status: 502 });
    }
    throw e;
  }
}
