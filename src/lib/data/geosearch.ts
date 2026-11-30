/**
 * NYC GeoSearch: address text -> candidate buildings (BBL + BIN).
 * Docs: https://geosearch.planninglabs.nyc/docs/  (verified 2026-11-30, see tech.md)
 */

export interface BuildingCandidate {
  label: string;
  borough: string;
  bbl: string; // 10 digits
  bin: string; // 7 digits
}

export const GEOSEARCH_URL = "https://geosearch.planninglabs.nyc/v2/search";
export const MIN_QUERY_LENGTH = 3;
export const MAX_CANDIDATES = 5;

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
    out.push({ label, borough, bbl, bin });
    if (out.length >= MAX_CANDIDATES) break;
  }
  return out;
}

export class GeoSearchError extends Error {}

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
