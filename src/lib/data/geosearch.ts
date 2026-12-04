/**
 * NYC GeoSearch: address text -> candidate buildings (BBL + BIN).
 * Docs: https://geosearch.planninglabs.nyc/docs/  (verified 2026-11-30, see tech.md)
 */

export interface BuildingCandidate {
  label: string;
  borough: string;
  bbl: string; // 10 digits
  bin: string; // 7 digits
  distanceM?: number; // metres from the user's location (reverse lookups only)
}

export const GEOSEARCH_URL = "https://geosearch.planninglabs.nyc/v2/search";
export const GEOSEARCH_REVERSE_URL = "https://geosearch.planninglabs.nyc/v2/reverse";
export const MIN_QUERY_LENGTH = 3;
export const MAX_CANDIDATES = 5;
/** GPS is often 20-50 m off between tall buildings; past this the nearest NYC building isn't the one you're at. */
export const MAX_REVERSE_DISTANCE_M = 250;

const BBL_RE = /^[1-5]\d{9}$/;
const BIN_RE = /^[1-5]\d{6}$/;
// "Million BINs" (1000000, 2000000, ...) are placeholders for lots with no building.
const PLACEHOLDER_BIN_RE = /^[1-5]000000$/;

export function isValidBbl(v: unknown): v is string {
  return typeof v === "string" && BBL_RE.test(v);
}

export function isValidBin(v: unknown): v is string {
  return typeof v === "string" && BIN_RE.test(v) && !PLACEHOLDER_BIN_RE.test(v);
}

/** Strip the ", NY, USA" tail GeoSearch adds; keep street, borough. */
function tidyLabel(label: string): string {
  return label.replace(/,\s*NY,\s*USA$/i, "").trim();
}

/** Pure: GeoSearch JSON -> de-duplicated candidates with valid BBL and BIN. */
export function parseGeoSearch(json: unknown): BuildingCandidate[] {
  const features = (json as { features?: unknown })?.features;
  if (!Array.isArray(features)) return [];

  const seen = new Set<string>();
  const out: BuildingCandidate[] = [];
  for (const f of features) {
    const p = (f as { properties?: Record<string, unknown> })?.properties;
    if (!p) continue;
    const pad = (p.addendum as { pad?: { bbl?: unknown; bin?: unknown } } | undefined)?.pad;
    const bbl = pad?.bbl;
    const bin = pad?.bin;
    if (!isValidBbl(bbl) || !isValidBin(bin)) continue; // R1.4
    if (seen.has(bin)) continue; // aliases of the same building
    seen.add(bin);
    const label = typeof p.label === "string" ? tidyLabel(p.label) : "";
    const borough = typeof p.borough === "string" ? p.borough : "";
    if (!label) continue;
    const km = p.distance;
    const c: BuildingCandidate = { label, borough, bbl, bin };
    if (typeof km === "number" && Number.isFinite(km) && km >= 0) c.distanceM = Math.round(km * 1000);
    out.push(c);
    if (out.length >= MAX_CANDIDATES) break;
  }
  return out;
}

export class GeoSearchError extends Error {}

/** "about 20 m away": GPS is not precise, so round to 10 m and never claim less than 10. */
export function distanceLabel(m: number | undefined): string | null {
  if (typeof m !== "number" || !Number.isFinite(m) || m < 0) return null;
  return `about ${Math.max(10, Math.round(m / 10) * 10)} m away`;
}

/** NYC's bounding box, with a little slack (R20.4). Outside it no lookup is made. It is a box, so parts of
 *  New Jersey pass; `reverseGeocode` also drops buildings farther than MAX_REVERSE_DISTANCE_M away. */
export function isInNyc(lat: unknown, lon: unknown): boolean {
  return (
    typeof lat === "number" && typeof lon === "number" &&
    Number.isFinite(lat) && Number.isFinite(lon) &&
    lat >= 40.47 && lat <= 40.93 && lon >= -74.27 && lon <= -73.68
  );
}

/** I/O: call GeoSearch from the server (R1.6). */
export async function resolveAddress(
  text: string,
  fetchImpl: typeof fetch = fetch,
): Promise<BuildingCandidate[]> {
  const q = text.trim();
  if (q.length < MIN_QUERY_LENGTH) return [];
  const url = `${GEOSEARCH_URL}?text=${encodeURIComponent(q)}&size=10`;
  let res: Response;
  try {
    res = await fetchImpl(url, {
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 86400 },
    } as RequestInit);
  } catch (e) {
    throw new GeoSearchError(`GeoSearch unreachable: ${(e as Error).message}`);
  }
  if (!res.ok) throw new GeoSearchError(`GeoSearch HTTP ${res.status}`);
  return parseGeoSearch(await res.json());
}

/** I/O: nearest buildings to a point (R20.3). Coordinates are rounded to ~1 m and never logged. */
export async function reverseGeocode(
  lat: number,
  lon: number,
  fetchImpl: typeof fetch = fetch,
): Promise<BuildingCandidate[]> {
  if (!isInNyc(lat, lon)) return [];
  const url = `${GEOSEARCH_REVERSE_URL}?point.lat=${lat.toFixed(5)}&point.lon=${lon.toFixed(5)}&size=10`;
  let res: Response;
  try {
    res = await fetchImpl(url, { signal: AbortSignal.timeout(8000), cache: "no-store" } as RequestInit);
  } catch {
    throw new GeoSearchError("GeoSearch reverse unreachable");
  }
  if (!res.ok) throw new GeoSearchError(`GeoSearch reverse HTTP ${res.status}`);
  return parseGeoSearch(await res.json()).filter((c) => c.distanceM === undefined || c.distanceM <= MAX_REVERSE_DISTANCE_M);
}
