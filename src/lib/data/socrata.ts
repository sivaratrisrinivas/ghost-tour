/**
 * Minimal Socrata SODA client for data.cityofnewyork.us.
 * Server-only. No key needed; SOCRATA_APP_TOKEN raises rate limits (R2.7).
 */
import { OPEN_DATA_ORIGIN, type DatasetId } from "@/lib/tour/types";

export const ROW_LIMIT = 2000;
export const LOOKBACK_YEARS = 5;
const TIMEOUT_MS = 10_000;

export type Row = Record<string, unknown>;
export type FetchLike = typeof fetch;

export class SocrataError extends Error {
  constructor(
    public dataset: DatasetId,
    message: string,
  ) {
    super(message);
  }
}

/** Quote a value as a SoQL string literal (single quotes doubled). */
export function soqlString(v: string): string {
  return `'${v.replace(/'/g, "''")}'`;
}

/** Floating timestamp N years before `now`, as SoQL expects: 2021-11-30T00:00:00 */
export function lookbackStart(now: Date, years = LOOKBACK_YEARS): string {
  const d = new Date(Date.UTC(now.getUTCFullYear() - years, now.getUTCMonth(), now.getUTCDate()));
  return d.toISOString().slice(0, 19);
}

function headers(): HeadersInit {
  const token = process.env.SOCRATA_APP_TOKEN;
  return token ? { "X-App-Token": token, Accept: "application/json" } : { Accept: "application/json" };
}

export function buildQueryUrl(dataset: DatasetId, params: Record<string, string>): string {
  const qs = new URLSearchParams(params).toString();
  return `${OPEN_DATA_ORIGIN}/resource/${dataset}.json?${qs}`;
}

export async function sodaQuery(
  dataset: DatasetId,
  params: Record<string, string>,
  fetchImpl: FetchLike = fetch,
): Promise<Row[]> {
  const url = buildQueryUrl(dataset, params);
  let res: Response;
  try {
    res = await fetchImpl(url, {
      headers: headers(),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: 3600 },
    } as RequestInit);
  } catch (e) {
    throw new SocrataError(dataset, `unreachable: ${(e as Error).message}`);
  }
  if (!res.ok) throw new SocrataError(dataset, `HTTP ${res.status}`);
  const body: unknown = await res.json();
  if (!Array.isArray(body)) throw new SocrataError(dataset, "unexpected response shape");
  return body.filter((r): r is Row => typeof r === "object" && r !== null);
}

/** Dataset "last updated" as ISO string, from the view metadata `rowsUpdatedAt` (Unix seconds). */
export async function datasetUpdatedAt(
  dataset: DatasetId,
  fetchImpl: FetchLike = fetch,
): Promise<string | null> {
  try {
    const res = await fetchImpl(`${OPEN_DATA_ORIGIN}/api/views/${dataset}.json`, {
      headers: headers(),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: 21600 },
    } as RequestInit);
    if (!res.ok) return null;
    return parseRowsUpdatedAt(await res.json());
  } catch {
    return null;
  }
}

export function parseRowsUpdatedAt(meta: unknown): string | null {
  const t = (meta as { rowsUpdatedAt?: unknown })?.rowsUpdatedAt;
  if (typeof t !== "number" || !Number.isFinite(t) || t <= 0) return null;
  return new Date(t * 1000).toISOString();
}

/** Read a text field; anything non-string becomes "". */
export function str(row: Row, key: string): string {
  const v = row[key];
  if (typeof v === "string") return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return "";
}

/** Socrata floating timestamp ("2026-11-18T00:00:00.000") -> "2026-11-18", or null if invalid. */
export function isoDay(v: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
  if (!m) return null;
  const [, y, mo, d] = m;
  const date = new Date(Date.UTC(+y, +mo - 1, +d));
  if (date.getUTCFullYear() !== +y || date.getUTCMonth() !== +mo - 1 || date.getUTCDate() !== +d) return null;
  return `${y}-${mo}-${d}`;
}
