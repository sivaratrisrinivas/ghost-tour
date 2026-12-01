/**
 * Golden-set check (design.md §6, R8.5).
 *   npm run golden              compare every golden building's stops to fixtures/golden/expected.json
 *   npm run golden -- --update  rewrite expected.json after a deliberate rule change
 * Exit 1 if any stop disappeared or lost evidence IDs. New stops and new IDs are reported, not failures.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { FIXTURE_ROOT, loadFixtureBundle, readFixtureIndex } from "@/lib/data/source";
import { assembleTour, type DroppedStop } from "@/lib/tour/build-tour";

/** slug -> ruleId -> sorted "dataset:id" evidence keys. */
export type Golden = Record<string, Record<string, string[]>>;

export interface GoldenDiff {
  slug: string;
  ruleId: string;
  kind: "stop-lost" | "evidence-lost" | "stop-new" | "evidence-new";
  ids: string[];
}

/** Unit-level golden cases (R9.7): only the "This flat" stop is compared, under "<slug>@<apt>". */
export const GOLDEN_UNITS: readonly { slug: string; apt: string }[] = [{ slug: "2182-barnes-ave-bronx", apt: "154" }];

export const EXPECTED_PATH = path.join(FIXTURE_ROOT, "expected.json");
const SHOW = 10;

export function compareGolden(expected: Golden, actual: Golden): GoldenDiff[] {
  const out: GoldenDiff[] = [];
  for (const slug of [...new Set([...Object.keys(expected), ...Object.keys(actual)])].sort()) {
    const exp = expected[slug] ?? {};
    const act = actual[slug] ?? {};
    for (const ruleId of [...new Set([...Object.keys(exp), ...Object.keys(act)])].sort()) {
      const e = exp[ruleId];
      const a = act[ruleId];
      if (e && !a) out.push({ slug, ruleId, kind: "stop-lost", ids: e });
      else if (!e && a) out.push({ slug, ruleId, kind: "stop-new", ids: a });
      else if (e && a) {
        const aSet = new Set(a);
        const eSet = new Set(e);
        const lost = e.filter((id) => !aSet.has(id));
        const gained = a.filter((id) => !eSet.has(id));
        if (lost.length) out.push({ slug, ruleId, kind: "evidence-lost", ids: lost });
        if (gained.length) out.push({ slug, ruleId, kind: "evidence-new", ids: gained });
      }
    }
  }
  return out;
}

export const isLoss = (d: GoldenDiff) => d.kind === "stop-lost" || d.kind === "evidence-lost";

export function formatDiff(d: GoldenDiff): string {
  const ids = d.ids.slice(0, SHOW).join(", ") + (d.ids.length > SHOW ? `, … (+${d.ids.length - SHOW} more)` : "");
  const what = {
    "stop-lost": `STOP LOST (had ${d.ids.length} records)`,
    "evidence-lost": `LOST ${d.ids.length} evidence records`,
    "stop-new": `new stop with ${d.ids.length} records`,
    "evidence-new": `gained ${d.ids.length} evidence records`,
  }[d.kind];
  return `${isLoss(d) ? "✗" : "+"} ${d.slug} / ${d.ruleId}: ${what}: ${ids}`;
}

/** Build every golden building's tour from fixtures (same code path as the app) and collect evidence keys. */
export async function currentGolden(root = FIXTURE_ROOT): Promise<{ golden: Golden; dropped: (DroppedStop & { slug: string })[] }> {
  const golden: Golden = {};
  const dropped: (DroppedStop & { slug: string })[] = [];
  for (const entry of await readFixtureIndex(root)) {
    const bundle = await loadFixtureBundle(entry, root);
    const tour = assembleTour(entry, bundle, new Date(entry.savedAt), (d) => dropped.push({ slug: entry.slug, ...d }));
    golden[entry.slug] = Object.fromEntries(
      tour.stops.map((s) => [s.ruleId, s.evidence.map((r) => `${r.dataset}:${r.id}`).sort()]),
    );
    for (const { apt } of GOLDEN_UNITS.filter((u) => u.slug === entry.slug)) {
      const key = `${entry.slug}@${apt}`;
      const unitTour = assembleTour(entry, bundle, new Date(entry.savedAt), (d) => dropped.push({ slug: key, ...d }), { apt });
      golden[key] = Object.fromEntries(
        unitTour.stops.filter((s) => s.ruleId === "this-flat").map((s) => [s.ruleId, s.evidence.map((r) => `${r.dataset}:${r.id}`).sort()]),
      );
    }
  }
  return { golden, dropped };
}

async function main() {
  const update = process.argv.includes("--update");
  const { golden, dropped } = await currentGolden();
  // Losses go to stderr: Kiro shows a failing hook's stderr to the user as a warning.
  for (const d of dropped) console.error(`✗ ${d.slug} / ${d.ruleId}: stop failed validation: ${d.reason}`);

  if (update) {
    await writeFile(EXPECTED_PATH, JSON.stringify(golden, null, 1) + "\n");
    const n = Object.values(golden).reduce((k, g) => k + Object.keys(g).length, 0);
    console.log(`golden: wrote ${path.relative(process.cwd(), EXPECTED_PATH)} (${n} stops)`);
    return;
  }

  let expected: Golden;
  try {
    expected = JSON.parse(await readFile(EXPECTED_PATH, "utf8")) as Golden;
  } catch {
    console.error("golden: no expected.json yet. Run `npm run golden -- --update` first.");
    process.exit(1);
  }
  const diffs = compareGolden(expected, golden);
  for (const d of diffs) (isLoss(d) ? console.error : console.log)(formatDiff(d));
  const losses = diffs.filter(isLoss).length;
  const stops = Object.values(golden).reduce((k, g) => k + Object.keys(g).length, 0);
  if (losses || dropped.length) {
    console.error(`golden: FAIL, ${losses} stop(s) lost evidence${dropped.length ? `, ${dropped.length} failed validation` : ""}. If this is deliberate, run \`npm run golden -- --update\`.`);
    process.exit(1);
  }
  console.log(`golden: OK, ${stops} stops across ${Object.keys(golden).length} buildings kept all their evidence${diffs.length ? ` (${diffs.length} additions)` : ""}.`);
}

if (process.argv[1]?.endsWith("golden-check.ts")) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
