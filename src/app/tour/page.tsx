import Link from "next/link";
import DemoLinks from "@/components/DemoLinks";
import Disclaimer from "@/components/Disclaimer";
import EmptyState from "@/components/EmptyState";
import StopCard from "@/components/StopCard";
import SummaryHeader from "@/components/SummaryHeader";
import { isValidBbl, isValidBin } from "@/lib/data/geosearch";
import { NoFixtureError, loadRecords, readFixtureIndex } from "@/lib/data/source";
import { tourHref } from "@/lib/tour/href";
import { buildTourForBuilding, type Tour } from "@/lib/tour/build-tour";

function one(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8">{children}</main>;
}

async function Message({ title, body, retryHref }: { title: string; body: string; retryHref?: string }) {
  const demos = await readFixtureIndex();
  return (
    <Shell>
      <h1 className="text-2xl font-bold text-slate-50">{title}</h1>
      <p className="mt-3 text-lg text-slate-300">{body}</p>
      <div className="mt-6 flex flex-col gap-3 text-lg">
        {retryHref && (
          <Link href={retryHref} className="text-amber-300 underline">
            Try again
          </Link>
        )}
        <Link href="/" className="text-amber-300 underline">
          Search for another address
        </Link>
      </div>
      <DemoLinks demos={demos} heading="Demo buildings with saved records" />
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
    return (
      <Message
        title="City records are not reachable right now"
        body="NYC Open Data didn't answer. Try again in a minute."
        retryHref={tourHref({ bbl, bin, label })}
      />
    );
  }

  const { stops } = tour;
  return (
    <Shell>
      <SummaryHeader label={label} bbl={bbl} bin={bin} summary={tour.summary} />

      {stops.length === 0 ? (
        <EmptyState />
      ) : (
        <ol className="mt-6 flex flex-col gap-4">
          {stops.map((s, i) => (
            <StopCard key={s.ruleId} stop={s} n={i + 1} total={stops.length} />
          ))}
        </ol>
      )}
      <Disclaimer />
    </Shell>
  );
}
