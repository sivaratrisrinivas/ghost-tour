/**
 * Summary header data (R2.5, R2.6, R5.4–R5.7). Pure. Produces display-ready strings so the UI
 * never computes counts or dates itself (structure.md).
 */
import { ROW_LIMIT } from "@/lib/data/socrata";
import type { DatasetStatus, RecordBundle } from "@/lib/data/source";
import { DATASETS, type DatasetId, type StopId, type Stop } from "@/lib/tour/types";

export interface DatasetLine {
  dataset: DatasetId;
  name: string;
  pageUrl: string;
  ok: boolean;
  /** Records in the query window (0 when the dataset failed). */
  count: number;
  /** e.g. "Nov 30, 2026", or null when the city didn't say. */
  asOf: string | null;
  truncated: boolean;
}

export interface StopLine {
  ruleId: StopId;
  area: string;
  count: number;
}

export interface TourSummary {
  totalRecords: number;
  datasets: DatasetLine[];
  stops: StopLine[];
  /** Data notices: saved-records banner, failed datasets, truncation. */
  notices: string[];
  /** HPD Online building page, when the records include HPD's building ID. */
  hpdOnlineUrl: string | null;
}

export const OLD_VIOLATIONS_NOTE =
  "Old violations can stay open in city records even after the problem was fixed, if the repair was never certified with the city. Ask for proof of repair rather than assuming the problem is still there.";

export const DISCLAIMER =
  "Ghost Tour shows public NYC records as they appear in NYC Open Data. Records can be incomplete, late or wrong. This is not legal advice or a building inspection.";

export function hpdOnlineUrl(buildingId: string | null): string | null {
  return buildingId && /^\d+$/.test(buildingId) ? `https://hpdonline.nyc.gov/hpdonline/building/${buildingId}` : null;
}

/** ISO date or timestamp -> "Nov 30, 2026" (New York time), or null if it isn't a date. */
export function formatDay(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });
}

function datasetLine(s: DatasetStatus, count: number): DatasetLine {
  return {
    dataset: s.dataset,
    name: DATASETS[s.dataset]?.short ?? s.name,
    pageUrl: s.pageUrl,
    ok: s.ok,
    count: s.ok ? count : 0,
    asOf: formatDay(s.updatedAt),
    truncated: s.ok && s.truncated,
  };
}

export function summarize(
  bundle: Pick<RecordBundle, "datasets" | "origin" | "savedAt" | "hpdBuildingId">,
  countsByDataset: Record<DatasetId, number>,
  stops: Stop[],
): TourSummary {
  const datasets = bundle.datasets.map((s) => datasetLine(s, countsByDataset[s.dataset] ?? 0));
  const notices: string[] = [];
  if (bundle.origin === "fixture") {
    const saved = formatDay(bundle.savedAt);
    notices.push(`Showing saved records${saved ? ` from ${saved}` : ""}, not live city data.`);
  }
  for (const d of datasets) {
    if (!d.ok) notices.push(`${d.name} could not be loaded, so this tour leaves them out.`);
  }
  for (const d of datasets) {
    if (d.truncated) notices.push(`${d.name}: only the most recent ${ROW_LIMIT} records are shown.`);
  }
  return {
    totalRecords: datasets.reduce((n, d) => n + d.count, 0),
    datasets,
    stops: stops.map((s) => ({ ruleId: s.ruleId, area: s.area, count: s.facts.count })),
    notices,
    hpdOnlineUrl: hpdOnlineUrl(bundle.hpdBuildingId),
  };
}
