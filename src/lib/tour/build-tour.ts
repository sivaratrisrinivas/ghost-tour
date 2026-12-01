/**
 * Tour assembly (design.md §1 steps 3–6): records -> rules -> validate -> Tour.
 * `assembleTour` is pure. `buildTourForBuilding` adds the one I/O step (loading records).
 */
import { runRules } from "@/lib/rules/engine";
import { summarize, type TourSummary } from "@/lib/tour/summary";
import { validateStop } from "@/lib/tour/validate";
import { DATASET_IDS, type DatasetId, type RuleId, type Stop } from "@/lib/tour/types";
import type { Building, DatasetStatus, RecordBundle } from "@/lib/data/source";

export interface Tour {
  building: Building;
  /** Validated stops only, in display order. */
  stops: Stop[];
  countsByDataset: Record<DatasetId, number>;
  countsByRule: Partial<Record<RuleId, number>>;
  datasets: DatasetStatus[];
  origin: "live" | "fixture";
  savedAt?: string;
  hpdBuildingId: string | null;
  /** ISO time the tour was built. */
  generatedAt: string;
  /** Display-ready header data (R5.4–R5.7). */
  summary: TourSummary;
}

export interface DroppedStop {
  ruleId: RuleId;
  reason: string;
}

export type DropLogger = (d: DroppedStop) => void;

const logDrop: DropLogger = (d) => console.warn(`[tour] dropped stop ${d.ruleId}: ${d.reason}`);

export function assembleTour(building: Building, bundle: RecordBundle, now: Date, log: DropLogger = logDrop): Tour {
  const stops: Stop[] = [];
  for (const stop of runRules(bundle.records)) {
    const v = validateStop(stop);
    if (v.ok) stops.push(stop);
    else log({ ruleId: stop.ruleId, reason: v.reason }); // R4.4
  }

  const countsByDataset = Object.fromEntries(DATASET_IDS.map((d) => [d, 0])) as Record<DatasetId, number>;
  for (const r of bundle.records) if (r.dataset in countsByDataset) countsByDataset[r.dataset]++;

  const countsByRule: Partial<Record<RuleId, number>> = {};
  for (const s of stops) countsByRule[s.ruleId] = s.facts.count;

  return {
    building,
    stops,
    countsByDataset,
    countsByRule,
    datasets: bundle.datasets,
    origin: bundle.origin,
    ...(bundle.savedAt ? { savedAt: bundle.savedAt } : {}),
    hpdBuildingId: bundle.hpdBuildingId,
    generatedAt: now.toISOString(),
    summary: summarize(bundle, countsByDataset, stops),
  };
}

export async function buildTourForBuilding(
  building: Building,
  load: (b: Building) => Promise<RecordBundle>,
  now = new Date(),
): Promise<Tour> {
  return assembleTour(building, await load(building), now);
}
