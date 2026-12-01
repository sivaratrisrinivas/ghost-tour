import TourMessage from "@/components/TourMessage";
import { isValidBbl, isValidBin } from "@/lib/data/geosearch";
import { NoFixtureError, loadRecords } from "@/lib/data/source";
import { parseApt } from "@/lib/tour/flat";
import { tourHref } from "@/lib/tour/href";
import { buildTourForBuilding, type Tour } from "@/lib/tour/build-tour";

export function one(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

export type TourLoad = { ok: true; tour: Tour; bbl: string; bin: string; label: string; apt: string | null } | { ok: false; view: React.ReactNode };

/** Shared by /tour and /tour/records: query guard, record loading and the design.md §9 error pages. */
export async function loadTour(sp: Record<string, string | string[] | undefined>): Promise<TourLoad> {
  const bbl = one(sp.bbl);
  const bin = one(sp.bin);
  const label = one(sp.label).slice(0, 120);
  const apt = parseApt(one(sp.apt));

  // Checked before any API call: these values go into SoQL queries.
  if (!isValidBbl(bbl) || !isValidBin(bin)) {
    return { ok: false, view: <TourMessage title="That building link looks broken" body="The building ID in this link isn't valid." /> };
  }

  let tour: Tour;
  try {
    tour = await buildTourForBuilding({ bbl, bin, label }, loadRecords, new Date(), { apt });
  } catch (e) {
    if (e instanceof NoFixtureError) {
      return {
        ok: false,
        view: <TourMessage title="No saved records for this building" body="This copy of Ghost Tour only has saved records for the demo buildings." />,
      };
    }
    throw e;
  }

  if (tour.datasets.every((d) => !d.ok)) {
    return {
      ok: false,
      view: (
        <TourMessage
          title="City records are not reachable right now"
          body="NYC Open Data didn't answer. Try again in a minute."
          retryHref={tourHref({ bbl, bin, label, apt })}
        />
      ),
    };
  }

  return { ok: true, tour, bbl, bin, label, apt };
}
