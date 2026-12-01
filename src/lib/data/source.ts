/**
 * Record source switch: live APIs or saved golden-set fixtures (design.md §2.4).
 * Server-only (reads the filesystem in fixture mode).
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { BuildingCandidate } from "@/lib/data/geosearch";
import { HPD_DATASET, fetchHpd, hpdBuildingId, normalizeHpd } from "@/lib/data/hpd-violations";
import { DOB_DATASET, fetchDob, normalizeDob } from "@/lib/data/dob-complaints";
import { NYC311_DATASET, fetch311, normalize311 } from "@/lib/data/nyc311";
import { ROW_LIMIT, datasetUpdatedAt, type FetchLike, type Row } from "@/lib/data/socrata";
import { DATASETS, datasetPageUrl, type DatasetId, type EvidenceRecord } from "@/lib/tour/types";

export type Building = Pick<BuildingCandidate, "bbl" | "bin" | "label">;

export interface DatasetStatus {
  dataset: DatasetId;
  name: string;
  pageUrl: string;
  ok: boolean;
  error?: string;
  count: number;
  truncated: boolean;
  /** ISO time the dataset was last updated by the city (null if unknown). */
  updatedAt: string | null;
}

export interface RecordBundle {
  records: EvidenceRecord[];
  datasets: DatasetStatus[];
  origin: "live" | "fixture";
  /** When the fixture was captured (fixture origin only). */
  savedAt?: string;
  hpdBuildingId: string | null;
}

/** Datasets wired in, in display order. */
export const ACTIVE_DATASETS: DatasetId[] = [HPD_DATASET, NYC311_DATASET, DOB_DATASET];

// ---------- fixtures ----------

export const FIXTURE_ROOT = path.join(process.cwd(), "fixtures", "golden");

export interface FixtureIndexEntry {
  slug: string;
  label: string;
  bbl: string;
  bin: string;
  savedAt: string;
  note?: string;
}

export interface FixtureMeta {
  savedAt: string;
  updatedAt: Partial<Record<DatasetId, string | null>>;
}

export async function readFixtureIndex(root = FIXTURE_ROOT): Promise<FixtureIndexEntry[]> {
  try {
    return JSON.parse(await readFile(path.join(root, "index.json"), "utf8")) as FixtureIndexEntry[];
  } catch {
    return [];
  }
}

export async function findFixture(b: Pick<Building, "bbl" | "bin">, root = FIXTURE_ROOT) {
  const index = await readFixtureIndex(root);
  return index.find((e) => e.bin === b.bin && e.bbl === b.bbl) ?? null;
}

/** `now` is the 5-year cutoff reference for DOB, whose window is applied in code. */
function normalizeFor(dataset: DatasetId, rows: Row[], now: Date): EvidenceRecord[] {
  switch (dataset) {
    case HPD_DATASET:
      return normalizeHpd(rows);
    case NYC311_DATASET:
      return normalize311(rows);
    case DOB_DATASET:
      return normalizeDob(rows, now);
    default:
      return [];
  }
}

export async function loadFixtureBundle(entry: FixtureIndexEntry, root = FIXTURE_ROOT): Promise<RecordBundle> {
  // Fixture files are shipped via outputFileTracingIncludes in next.config.ts, so skip whole-project tracing here.
  const dir = path.join(/*turbopackIgnore: true*/ root, entry.slug);
  const meta = JSON.parse(await readFile(path.join(dir, "meta.json"), "utf8")) as FixtureMeta;
  const records: EvidenceRecord[] = [];
  const datasets: DatasetStatus[] = [];
  let hpdId: string | null = null;
  for (const ds of ACTIVE_DATASETS) {
    let rows: Row[] = [];
    let ok = true;
    try {
      rows = JSON.parse(await readFile(path.join(dir, `${ds}.json`), "utf8")) as Row[];
    } catch {
      ok = false;
    }
    // Use the capture time, so saved DOB records do not age out of the window.
    const recs = normalizeFor(ds, rows, new Date(meta.savedAt));
    if (ds === HPD_DATASET) hpdId = hpdBuildingId(rows);
    records.push(...recs);
    datasets.push(status(ds, { ok, count: recs.length, truncated: rows.length >= ROW_LIMIT, updatedAt: meta.updatedAt[ds] ?? null, error: ok ? undefined : "not in saved set" }));
  }
  return { records, datasets, origin: "fixture", savedAt: meta.savedAt, hpdBuildingId: hpdId };
}

// ---------- live ----------

function status(dataset: DatasetId, s: Omit<DatasetStatus, "dataset" | "name" | "pageUrl">): DatasetStatus {
  return { dataset, name: DATASETS[dataset].name, pageUrl: datasetPageUrl(dataset), ...s };
}

async function loadLiveBundle(b: Building, now: Date, fetchImpl?: FetchLike): Promise<RecordBundle> {
  const [hpd, s311, dob, hpdUpdated, s311Updated, dobUpdated] = await Promise.allSettled([
    fetchHpd(b.bbl, now, fetchImpl),
    fetch311(b.bbl, now, fetchImpl),
    fetchDob(b.bin, now, fetchImpl),
    datasetUpdatedAt(HPD_DATASET, fetchImpl),
    datasetUpdatedAt(NYC311_DATASET, fetchImpl),
    datasetUpdatedAt(DOB_DATASET, fetchImpl),
  ]);
  const updated = (r: PromiseSettledResult<string | null>) => (r.status === "fulfilled" ? r.value : null);
  const records: EvidenceRecord[] = [];
  const datasets: DatasetStatus[] = [];
  const add = (
    ds: DatasetId,
    r: PromiseSettledResult<{ records: EvidenceRecord[]; truncated: boolean }>,
    u: PromiseSettledResult<string | null>,
  ) => {
    if (r.status === "fulfilled") {
      records.push(...r.value.records);
      datasets.push(status(ds, { ok: true, count: r.value.records.length, truncated: r.value.truncated, updatedAt: updated(u) }));
    } else {
      console.error(`[source] ${ds} failed:`, (r.reason as Error)?.message);
      datasets.push(status(ds, { ok: false, error: "could not be loaded", count: 0, truncated: false, updatedAt: updated(u) }));
    }
  };
  add(HPD_DATASET, hpd, hpdUpdated);
  add(NYC311_DATASET, s311, s311Updated);
  add(DOB_DATASET, dob, dobUpdated);
  return {
    records,
    datasets,
    origin: "live",
    hpdBuildingId: hpd.status === "fulfilled" ? hpd.value.hpdBuildingId : null,
  };
}

// ---------- entry point ----------

export interface LoadOptions {
  mode?: "live" | "fixtures";
  now?: Date;
  fetchImpl?: FetchLike;
  fixtureRoot?: string;
}

export class NoFixtureError extends Error {}

export function dataSourceMode(): "live" | "fixtures" {
  return process.env.DATA_SOURCE === "fixtures" ? "fixtures" : "live";
}

/**
 * Load all records for a building.
 * - fixtures mode: golden set only, no network (R2.8).
 * - live mode: all datasets in parallel; a failed dataset doesn't sink the rest (R2.5).
 *   If any dataset fails and a golden fixture exists, serve the whole fixture instead so the
 *   tour never mixes live and saved data (R2.9).
 */
export async function loadRecords(b: Building, opts: LoadOptions = {}): Promise<RecordBundle> {
  const mode = opts.mode ?? dataSourceMode();
  const root = opts.fixtureRoot ?? FIXTURE_ROOT;
  if (mode === "fixtures") {
    const entry = await findFixture(b, root);
    if (!entry) throw new NoFixtureError(`no saved records for BIN ${b.bin}`);
    return loadFixtureBundle(entry, root);
  }
  const live = await loadLiveBundle(b, opts.now ?? new Date(), opts.fetchImpl);
  if (live.datasets.some((d) => !d.ok)) {
    const entry = await findFixture(b, root);
    if (entry) return loadFixtureBundle(entry, root);
  }
  return live;
}
