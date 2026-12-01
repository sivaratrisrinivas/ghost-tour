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
    <main className="page-glow safe-page mx-auto flex w-full max-w-xl flex-1 flex-col lg:max-w-3xl">
      <p className="flex items-center gap-2 text-[15px] font-semibold text-ink-2">
        <Icon name="ghost" className="h-5 w-5" />
        Ghost Tour
      </p>
      {/* R16.1: the search is the screen. One tap on a suggestion opens the tour. */}
      <section className="mt-[14vh] lg:my-auto lg:pb-[8vh]">
        <h1 className="title-xl text-ink">
          What the walls
          <br />
          won&apos;t tell you.
        </h1>
        <p className="mt-4 max-w-md text-[19px] leading-snug text-ink-2 lg:mt-6 lg:max-w-lg lg:text-[21px]">
          Type the address of the flat you&apos;re about to see. Get where to look and what to ask, from the city&apos;s own records.
        </p>
        <div className="mt-8 max-w-xl lg:mt-10">
          <AddressSearch demos={demos} />
        </div>
        {demo && (
          <Link
            href={tourHref({ ...demo, apt: DEMO.apt })}
            className="press mt-6 inline-flex min-h-11 items-center gap-2 text-[17px] font-medium text-accent hover:text-accent-hover"
          >
            <Icon name="lantern" className="lantern-swing h-5 w-5 shrink-0" />
            Try the demo tour
            <Icon name="chevron-right" className="h-4 w-4" />
          </Link>
        )}
      </section>
    </main>
  );
}
