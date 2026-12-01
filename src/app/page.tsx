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
      <header className="flashlight relative mb-8">
        <h1 className="flex items-center gap-2 text-3xl font-bold text-slate-50">
          <Icon name="ghost" className="h-9 w-9 text-slate-200" />
          Ghost Tour
        </h1>
        <p className="mt-2 text-lg text-slate-300">What to look at and what to ask at a NYC flat viewing, from the building&apos;s city records.</p>
      </header>
      {/* R16.1: the search is the screen. One tap on a suggestion opens the tour. */}
      <AddressSearch demos={demos} />
      {demo && (
        <Link
          href={tourHref({ ...demo, apt: DEMO.apt })}
          className="press mt-8 flex min-h-11 items-center gap-2 text-base text-slate-300 hover:text-amber-200"
        >
          <Icon name="lantern" className="lantern-swing h-5 w-5 shrink-0 text-amber-300" />
          <span>
            No address handy? <span className="font-semibold text-amber-300 underline underline-offset-4">Take the demo tour</span>
          </span>
        </Link>
      )}
    </main>
  );
}
