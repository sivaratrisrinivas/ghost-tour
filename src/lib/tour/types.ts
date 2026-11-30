/** Evidence model. See design.md §3. */

export const DATASETS = {
  "wvxf-dwi5": { name: "HPD Housing Maintenance Code Violations", short: "HPD violations", idField: "violationid" },
  "erm2-nwe9": { name: "311 Service Requests", short: "311 complaints", idField: "unique_key" },
  "eabe-havv": { name: "DOB Complaints Received", short: "DOB complaints", idField: "complaint_number" },
} as const;

export type DatasetId = keyof typeof DATASETS;
export const DATASET_IDS = Object.keys(DATASETS) as DatasetId[];

export const OPEN_DATA_ORIGIN = "https://data.cityofnewyork.us";

export function recordUrl(dataset: DatasetId, id: string): string {
  return `${OPEN_DATA_ORIGIN}/resource/${dataset}.json?${DATASETS[dataset].idField}=${encodeURIComponent(id)}`;
}

export function datasetPageUrl(dataset: DatasetId): string {
  return `${OPEN_DATA_ORIGIN}/d/${dataset}`;
}

export type HpdClass = "A" | "B" | "C" | "I";

export interface EvidenceRecord {
  dataset: DatasetId;
  /** Dataset-native record ID. Never empty. */
  id: string;
  /** ISO date, yyyy-mm-dd. */
  date: string;
  /** Verbatim status from the record ("" if the record has none). */
  status: string;
  /** Whether the record counts as open/unresolved, derived from `status`. */
  open: boolean;
  /** Verbatim text from the record (or the official DOB category label). */
  summary: string;
  /** Link that resolves to exactly this record on data.cityofnewyork.us. */
  sourceUrl: string;
  hpdClass?: HpdClass;
  complaintType?: string;
  descriptor?: string;
  dobCategory?: string;
}

/** Result of fetching one dataset for one building. */
export interface DatasetFetch {
  records: EvidenceRecord[];
  /** Raw row count returned (before normalization drops). */
  rowCount: number;
  /** True when the API returned the per-request limit, so older rows may be missing. */
  truncated: boolean;
}

// ---------- stops and tours (design.md §3) ----------

export const RULE_IDS = ["leaks-mold", "heat-hot-water", "pests", "class-c-open", "electrical-fire-gas"] as const;
export type RuleId = (typeof RULE_IDS)[number];

export type Severity = "high" | "medium" | "low";

export interface StopFacts {
  count: number;
  openCount: number;
  /** ISO yyyy-mm-dd of the oldest evidence record. */
  firstDate: string;
  /** ISO yyyy-mm-dd of the newest evidence record. */
  lastDate: string;
  /** Records dated October through May (NYC heat season). */
  heatSeasonCount: number;
}

export interface Stop {
  ruleId: RuleId;
  area: string;
  icon: string;
  severity: Severity;
  /** e.g. "14 records, Mar 2022 – Jan 2026 (3 still open)" */
  factsLine: string;
  look: string;
  ask: string;
  facts: StopFacts;
  /** Newest first. Never empty on a validated stop. */
  evidence: EvidenceRecord[];
  textSource: "template" | "ai";
}
