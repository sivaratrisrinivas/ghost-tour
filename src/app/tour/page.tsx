import Link from "next/link";
import StopCard from "@/components/StopCard";
import { isValidBbl, isValidBin } from "@/lib/data/geosearch";
import { NoFixtureError, loadRecords } from "@/lib/data/source";
import { buildTourForBuilding, type Tour } from "@/lib/tour/build-tour";

function one(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8">{children}</main>;
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <Shell>
      <h1 className="text-2xl font-bold text-slate-50">{title}</h1>
      <p className="mt-3 text-lg text-slate-300">{body}</p>
      <p className="mt-6 text-lg">
        <Link href="/" className="text-amber-300 underline">
          Search for another address
        </Link>
      </p>
    </Shell>
  );
}

export default async function TourPage(props: PageProps<"/tour">) {
  const sp = await props.searchParams;
  const bbl = one(sp.bbl);
  const bin = one(sp.bin);
  const label = one(sp.label).slice(0, 120);

  // Checked before any API call: these values go into SoQL queries.
  if (!isValidBbl(bbl) || !isValidBin(bin)) {
    return <Message title="That building link looks broken" body="The building ID in this link isn't valid." />;
  }

  let tour: Tour;
  try {
    tour = await buildTourForBuilding({ bbl, bin, label }, loadRecords);
  } catch (e) {
    if (e instanceof NoFixtureError) {
      return <Message title="No saved records for this building" body="This copy of Ghost Tour only has saved records for the demo buildings." />;
    }
    throw e;
  }

  if (tour.datasets.every((d) => !d.ok)) {
    return <Message title="City records are not reachable right now" body="NYC Open Data didn't answer. Try again in a minute." />;
  }

  const { stops } = tour;
  return (
    <Shell>
      <h1 className="text-2xl font-bold text-slate-50">{label || "Selected building"}</h1>
      <p className="mt-1 text-sm text-slate-400">
        BBL {bbl} · BIN {bin}
      </p>
      {tour.origin === "fixture" && tour.savedAt && (
        <p className="mt-3 rounded border border-amber-400/40 p-2 text-base text-amber-200">
          Saved records from {tour.savedAt.slice(0, 10)}.
        </p>
      )}

      {stops.length === 0 ? (
        <p className="mt-6 text-lg text-slate-300">No ghosts on record for this building.</p>
      ) : (
        <ol className="mt-6 flex flex-col gap-4">
          {stops.map((s, i) => (
            <StopCard key={s.ruleId} stop={s} n={i + 1} total={stops.length} />
          ))}
        </ol>
      )}
    </Shell>
  );
}
