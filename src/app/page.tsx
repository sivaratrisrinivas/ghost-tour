import AddressSearch from "@/components/AddressSearch";
import Icon from "@/components/Icon";
import Link from "next/link";
import { readFixtureIndex } from "@/lib/data/source";
import { tourHref } from "@/lib/tour/href";

/** The demo path (task 17): the golden building with the most stops, and its golden unit. */
const DEMO = { slug: "2182-barnes-ave-bronx", apt: "154" };

export default async function Home() {
  const demos = (await readFixtureIndex()).map(({ slug, label, bbl, bin }) => ({ slug, label, bbl, bin }));
  const demo = demos.find((d) => d.slug === DEMO.slug);
  return (
    <main className="safe-page mx-auto w-full max-w-xl flex-1">
      <header className="flashlight relative">
        <Icon name="ghost" className="h-12 w-12 text-slate-200" />
        <h1 className="mt-3 text-3xl font-bold text-slate-50">Ghost Tour</h1>
        <p className="mt-2 mb-8 text-lg text-slate-300">
          Turn a NYC building&apos;s public records into a 10-minute viewing script: where to look,
          what to ask, and the city record behind each line.
        </p>
      </header>
      {demo && (
        <Link
          href={tourHref({ ...demo, apt: DEMO.apt })}
          className="press mb-8 flex items-center gap-3 rounded-card border border-amber-300/50 bg-amber-300/10 px-4 py-3 hover:border-amber-300"
        >
          <Icon name="lantern" className="lantern-swing h-6 w-6 shrink-0 text-amber-300" />
          <span>
            <span className="block text-lg font-semibold text-amber-200">Take the demo tour</span>
            <span className="block text-sm text-slate-300">
              {demo.label}, apt {DEMO.apt}
            </span>
          </span>
        </Link>
      )}
      <AddressSearch demos={demos} />
    </main>
  );
}
