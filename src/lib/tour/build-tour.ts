/**
 * Tour assembly (design.md §1 steps 3–6): records -> rules -> validate -> Tour.
 * `assembleTour` is pure. `buildTourForBuilding` adds the one I/O step (loading records).
 */
import { runRules } from "@/lib/rules/engine";
import { RULES } from "@/lib/rules/rules";
import { todayIso } from "@/lib/tour/facts";
import { buildFlatStop } from "@/lib/rules/flat";
import { buildComebacks, type Comeback } from "@/lib/tour/comebacks";
import { FLAT_NO_MATCH } from "@/lib/tour/flat";
import { summarize, type TourSummary } from "@/lib/tour/summary";
import { validateStop } from "@/lib/tour/validate";
import { DATASET_IDS, type DatasetId, type RuleId, type Stop, type StopId } from "@/lib/tour/types";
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
  /** Set when the user named a flat (R9). `note` is the no-match text, or null when the flat stop is shown. */
  flat: { apt: string; note: string | null } | null;
  /** Replies to common broker lines, built from validated stops (R11). */
  comebacks: Comeback[];
}

export interface TourOptions {
  /** Already checked with parseApt. */
  apt?: string | null;
}

export interface DroppedStop {
  ruleId: StopId;
  reason: string;
}

export type DropLogger = (d: DroppedStop) => void;

const logDrop: DropLogger = (d) => console.warn(`[tour] dropped stop ${d.ruleId}: ${d.reason}`);

export function assembleTour(
  building: Building,
  bundle: RecordBundle,
  now: Date,
  log: DropLogger = logDrop,
  opts: TourOptions = {},
): Tour {
  const apt = opts.apt ?? null;
  const asOf = todayIso(now);
  const flatStop = apt ? buildFlatStop(bundle.records, apt, asOf) : null;
  const stops: Stop[] = [];
  // R9.3: the flat stop goes first, and is validated like every other stop.
  for (const stop of [...(flatStop ? [flatStop] : []), ...runRules(bundle.records, RULES, asOf)]) {
    const v = validateStop(stop, asOf);
    if (v.ok) stops.push(stop);
    else log({ ruleId: stop.ruleId, reason: v.reason }); // R4.4
  }

  const countsByDataset = Object.fromEntries(DATASET_IDS.map((d) => [d, 0])) as Record<DatasetId, number>;
  for (const r of bundle.records) if (r.dataset in countsByDataset) countsByDataset[r.dataset]++;

  const countsByRule: Partial<Record<RuleId, number>> = {};
  for (const s of stops) if (s.ruleId !== "this-flat") countsByRule[s.ruleId] = s.facts.count;
  const flatShown = stops.some((s) => s.ruleId === "this-flat");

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
    flat: apt ? { apt, note: flatShown ? null : FLAT_NO_MATCH } : null,
    comebacks: buildComebacks(stops),
  };
}

export async function buildTourForBuilding(
  building: Building,
  load: (b: Building) => Promise<RecordBundle>,
  now = new Date(),
  opts: TourOptions = {},
): Promise<Tour> {
  return assembleTour(building, await load(building), now, logDrop, opts);
}
