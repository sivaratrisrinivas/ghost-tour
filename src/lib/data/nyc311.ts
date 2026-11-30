/** 311 Service Requests from 2020 to Present (erm2-nwe9), queried by BBL. The dataset has no BIN column. */
import { isValidBbl } from "@/lib/data/geosearch";
import {
  ROW_LIMIT,
  isoDay,
  lookbackStart,
  soqlString,
  sodaQuery,
  str,
  type FetchLike,
  type Row,
} from "@/lib/data/socrata";
import { recordUrl, type DatasetFetch, type EvidenceRecord } from "@/lib/tour/types";

export const NYC311_DATASET = "erm2-nwe9" as const;

const FIELDS = "unique_key,created_date,agency,complaint_type,descriptor,status,incident_address,bbl";

/** Agencies whose complaints are about the building itself (housing, pests). */
export const AGENCIES = ["HPD", "DOHMH"] as const;

const OPEN_STATUSES = new Set(["open", "pending", "in progress", "assigned", "started"]);

export function nyc311QueryParams(bbl: string, now: Date): Record<string, string> {
  if (!isValidBbl(bbl)) throw new Error(`invalid BBL: ${bbl}`);
  return {
    $select: FIELDS,
    $where: `bbl=${soqlString(bbl)} AND agency in(${AGENCIES.map(soqlString).join(",")}) AND created_date >= ${soqlString(lookbackStart(now))}`,
    $order: "created_date DESC, unique_key DESC",
    $limit: String(ROW_LIMIT),
  };
}

/** Pure: raw 311 rows -> evidence records. Rows without an ID or a valid date are dropped (R2.4). */
export function normalize311(rows: Row[]): EvidenceRecord[] {
  const out: EvidenceRecord[] = [];
  for (const row of rows) {
    const id = str(row, "unique_key");
    const date = isoDay(str(row, "created_date"));
    if (!id || !date) continue;
    const complaintType = str(row, "complaint_type");
    const descriptor = str(row, "descriptor");
    const status = str(row, "status");
    out.push({
      dataset: NYC311_DATASET,
      id,
      date,
      status,
      open: OPEN_STATUSES.has(status.toLowerCase()),
      summary: [complaintType, descriptor].filter(Boolean).join(" — "),
      sourceUrl: recordUrl(NYC311_DATASET, id),
      complaintType,
      descriptor,
    });
  }
  return out;
}

export interface Nyc311Fetch extends DatasetFetch {
  rows: Row[];
}

export async function fetch311(bbl: string, now = new Date(), fetchImpl?: FetchLike): Promise<Nyc311Fetch> {
  const rows = await sodaQuery(NYC311_DATASET, nyc311QueryParams(bbl, now), fetchImpl);
  return { rows, records: normalize311(rows), rowCount: rows.length, truncated: rows.length >= ROW_LIMIT };
}
