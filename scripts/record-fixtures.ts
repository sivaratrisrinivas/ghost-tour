/**
 * Save raw API responses for golden-set buildings.
 *   npm run fixtures:record -- "<slug>=<address>" ["<slug>=<address>" ...]
 * Writes fixtures/golden/<slug>/{geosearch,wvxf-dwi5,erm2-nwe9,eabe-havv,meta}.json and updates index.json.
 * Raw rows are stored (not normalized) so tests exercise the real normalizers.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { GEOSEARCH_URL, parseGeoSearch } from "@/lib/data/geosearch";
import { hpdQueryParams } from "@/lib/data/hpd-violations";
import { nyc311QueryParams } from "@/lib/data/nyc311";
import { ROW_LIMIT, datasetUpdatedAt, soqlString, sodaQuery } from "@/lib/data/socrata";
import type { FixtureIndexEntry, FixtureMeta } from "@/lib/data/source";

const ROOT = path.join(process.cwd(), "fixtures", "golden");

async function record(slug: string, address: string, now: Date): Promise<FixtureIndexEntry> {
  const geoRes = await fetch(`${GEOSEARCH_URL}?text=${encodeURIComponent(address)}&size=10`);
  const geo = await geoRes.json();
  const [c] = parseGeoSearch(geo);
  if (!c) throw new Error(`no GeoSearch match for ${address}`);

  const [hpd, s311, dob] = await Promise.all([
    sodaQuery("wvxf-dwi5", hpdQueryParams(c.bbl, now)),
    sodaQuery("erm2-nwe9", nyc311QueryParams(c.bbl, now)),
    // DOB dates are MM/DD/YYYY text, so the 5-year filter happens in code (task 12).
    sodaQuery("eabe-havv", {
      $select: "complaint_number,bin,date_entered,complaint_category,status,disposition_date",
      $where: `bin=${soqlString(c.bin)}`,
      $order: "complaint_number DESC",
      $limit: String(ROW_LIMIT),
    }),
  ]);
  const meta: FixtureMeta = {
    savedAt: now.toISOString(),
    updatedAt: {
      "wvxf-dwi5": await datasetUpdatedAt("wvxf-dwi5"),
      "erm2-nwe9": await datasetUpdatedAt("erm2-nwe9"),
      "eabe-havv": await datasetUpdatedAt("eabe-havv"),
    },
  };
  const dir = path.join(ROOT, slug);
  await mkdir(dir, { recursive: true });
  const w = (name: string, v: unknown) => writeFile(path.join(dir, name), JSON.stringify(v, null, 1) + "\n");
  await Promise.all([
    w("geosearch.json", geo),
    w("wvxf-dwi5.json", hpd),
    w("erm2-nwe9.json", s311),
    w("eabe-havv.json", dob),
    w("meta.json", meta),
  ]);
  console.log(`${slug}: ${c.label} bbl=${c.bbl} bin=${c.bin} hpd=${hpd.length} 311=${s311.length} dob=${dob.length}`);
  return { slug, label: c.label, bbl: c.bbl, bin: c.bin, savedAt: meta.savedAt };
}

async function main() {
  const args = process.argv.slice(2);
  if (!args.length) {
    console.error('usage: npm run fixtures:record -- "<slug>=<address>" ...');
    process.exit(1);
  }
  const now = new Date();
  let index: FixtureIndexEntry[] = [];
  try {
    index = JSON.parse(await readFile(path.join(ROOT, "index.json"), "utf8"));
  } catch {}
  for (const a of args) {
    const i = a.indexOf("=");
    const slug = a.slice(0, i);
    const address = a.slice(i + 1);
    if (!/^[a-z0-9-]+$/.test(slug) || !address) throw new Error(`bad arg: ${a}`);
    const entry = await record(slug, address, now);
    const prev = index.find((e) => e.slug === slug);
    index = [...index.filter((e) => e.slug !== slug), { ...entry, ...(prev?.note ? { note: prev.note } : {}) }];
  }
  index.sort((x, y) => x.slug.localeCompare(y.slug));
  await mkdir(ROOT, { recursive: true });
  await writeFile(path.join(ROOT, "index.json"), JSON.stringify(index, null, 2) + "\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
