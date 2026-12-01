/** HPD Housing Maintenance Code Violations (wvxf-dwi5), queried by BBL. */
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
import { recordUrl, type DatasetFetch, type EvidenceRecord, type HpdClass } from "@/lib/tour/types";

export const HPD_DATASET = "wvxf-dwi5" as const;

const FIELDS =
  "violationid,bbl,bin,buildingid,class,novdescription,inspectiondate,violationstatus,currentstatus,apartment,story";

export function hpdQueryParams(bbl: string, now: Date): Record<string, string> {
  if (!isValidBbl(bbl)) throw new Error(`invalid BBL: ${bbl}`);
  return {
    $select: FIELDS,
    $where: `bbl=${soqlString(bbl)} AND (inspectiondate >= ${soqlString(lookbackStart(now))} OR violationstatus = 'Open')`,
    $order: "inspectiondate DESC, violationid DESC",
    $limit: String(ROW_LIMIT),
  };
}

const CLASSES = new Set(["A", "B", "C", "I"]);

/** Pure: raw HPD rows -> evidence records. Rows without an ID or a valid date are dropped (R2.4). */
export function normalizeHpd(rows: Row[]): EvidenceRecord[] {
  const out: EvidenceRecord[] = [];
  for (const row of rows) {
    const id = str(row, "violationid");
    const date = isoDay(str(row, "inspectiondate"));
    if (!id || !date) continue;
    const status = str(row, "violationstatus");
    const cls = str(row, "class").toUpperCase();
    const apartment = str(row, "apartment").trim();
    const story = str(row, "story").trim();
    out.push({
      dataset: HPD_DATASET,
      id,
      date,
      status,
      open: status.toLowerCase() === "open",
      summary: str(row, "novdescription"),
      sourceUrl: recordUrl(HPD_DATASET, id),
      ...(CLASSES.has(cls) ? { hpdClass: cls as HpdClass } : {}),
      ...(apartment ? { apartment } : {}),
      ...(story ? { story } : {}),
    });
  }
  return out;
}

/** HPD's own building ID (for an HPD Online link), from the first row that has one. */
export function hpdBuildingId(rows: Row[]): string | null {
  for (const row of rows) {
    const id = str(row, "buildingid");
    if (/^\d+$/.test(id)) return id;
  }
  return null;
}

export interface HpdFetch extends DatasetFetch {
  hpdBuildingId: string | null;
  rows: Row[];
}

export async function fetchHpd(bbl: string, now = new Date(), fetchImpl?: FetchLike): Promise<HpdFetch> {
  const rows = await sodaQuery(HPD_DATASET, hpdQueryParams(bbl, now), fetchImpl);
  return {
    rows,
    records: normalizeHpd(rows),
    rowCount: rows.length,
    truncated: rows.length >= ROW_LIMIT,
    hpdBuildingId: hpdBuildingId(rows),
  };
}
