/**
 * DOB Complaints Received (eabe-havv), queried by BIN. The dataset has no BBL column, and
 * `date_entered` is MM/DD/YYYY text, so a SoQL range compare on it isn't reliable. The query
 * narrows by year suffix and the exact 5-year cutoff is applied in code (design.md §2.2).
 */
import { dobCategoryLabel } from "@/lib/data/dob-categories";
import { isValidBin } from "@/lib/data/geosearch";
import {
  LOOKBACK_YEARS,
  ROW_LIMIT,
  lookbackStart,
  soqlString,
  sodaQuery,
  str,
  type FetchLike,
  type Row,
} from "@/lib/data/socrata";
import { recordUrl, type DatasetFetch, type EvidenceRecord } from "@/lib/tour/types";

export const DOB_DATASET = "eabe-havv" as const;

const FIELDS = "complaint_number,bin,date_entered,complaint_category,status,disposition_date";

/** "MM/DD/YYYY" -> "YYYY-MM-DD", or null if it isn't a real calendar date. */
export function parseDobDate(v: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v);
  if (!m) return null;
  const [, mo, d, y] = m;
  const date = new Date(Date.UTC(+y, +mo - 1, +d));
  if (date.getUTCFullYear() !== +y || date.getUTCMonth() !== +mo - 1 || date.getUTCDate() !== +d) return null;
  return `${y}-${mo}-${d}`;
}

export function dobQueryParams(bin: string, now: Date): Record<string, string> {
  if (!isValidBin(bin)) throw new Error(`invalid BIN: ${bin}`);
  const thisYear = now.getUTCFullYear();
  const years = Array.from({ length: LOOKBACK_YEARS + 1 }, (_, i) => thisYear - LOOKBACK_YEARS + i);
  return {
    $select: FIELDS,
    $where: `bin=${soqlString(bin)} AND (${years.map((y) => `date_entered like ${soqlString(`%/${y}`)}`).join(" OR ")})`,
    $order: "complaint_number DESC",
    $limit: String(ROW_LIMIT),
  };
}

/**
 * Pure: raw DOB rows -> evidence records, newest first. Rows without an ID, with a bad date or
 * older than 5 years before `now` are dropped (R2.2, R2.4).
 */
export function normalizeDob(rows: Row[], now: Date): EvidenceRecord[] {
  const cutoff = lookbackStart(now).slice(0, 10);
  const out: EvidenceRecord[] = [];
  for (const row of rows) {
    const id = str(row, "complaint_number");
    const date = parseDobDate(str(row, "date_entered"));
    if (!id || !date || date < cutoff) continue;
    const code = str(row, "complaint_category").toUpperCase();
    const status = str(row, "status");
    out.push({
      dataset: DOB_DATASET,
      id,
      date,
      status,
      open: status.toUpperCase() === "ACTIVE",
      summary: code ? dobCategoryLabel(code) : "",
      sourceUrl: recordUrl(DOB_DATASET, id),
      ...(code ? { dobCategory: code } : {}),
    });
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export interface DobFetch extends DatasetFetch {
  rows: Row[];
}

export async function fetchDob(bin: string, now = new Date(), fetchImpl?: FetchLike): Promise<DobFetch> {
  const rows = await sodaQuery(DOB_DATASET, dobQueryParams(bin, now), fetchImpl);
  return { rows, records: normalizeDob(rows, now), rowCount: rows.length, truncated: rows.length >= ROW_LIMIT };
}
