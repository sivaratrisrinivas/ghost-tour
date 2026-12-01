/** Real evidence records from the golden-set fixtures, loaded through the same normalizers as the app. */
import { readFileSync } from "node:fs";
import { normalizeDob } from "@/lib/data/dob-complaints";
import { normalizeHpd } from "@/lib/data/hpd-violations";
import { normalize311 } from "@/lib/data/nyc311";
import type { EvidenceRecord } from "@/lib/tour/types";

export const GOLDEN_SLUGS = [
  "106-diamond-st-brooklyn",
  "1339-lincoln-pl-brooklyn",
  "1530-grand-concourse-bronx",
  "2182-barnes-ave-bronx",
] as const;

function rows(slug: string, dataset: string) {
  const j = JSON.parse(readFileSync(`fixtures/golden/${slug}/${dataset}.json`, "utf8"));
  return Array.isArray(j) ? j : j.rows;
}

export function goldenRecords(slug: string): EvidenceRecord[] {
  const savedAt = new Date(JSON.parse(readFileSync(`fixtures/golden/${slug}/meta.json`, "utf8")).savedAt);
  return [
    ...normalizeHpd(rows(slug, "wvxf-dwi5")),
    ...normalize311(rows(slug, "erm2-nwe9")),
    ...normalizeDob(rows(slug, "eabe-havv"), savedAt),
  ];
}

const ALL = GOLDEN_SLUGS.flatMap(goldenRecords);

/** Look up one real record by dataset and ID. Throws if the fixture no longer has it. */
export function rec(dataset: EvidenceRecord["dataset"], id: string): EvidenceRecord {
  const r = ALL.find((x) => x.dataset === dataset && x.id === id);
  if (!r) throw new Error(`fixture record ${dataset}:${id} not found`);
  return r;
}
