import AddressSearch from "@/components/AddressSearch";
import GhostGuide from "@/components/GhostGuide";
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
    <main className="page-glow safe-page mx-auto flex w-full max-w-xl flex-1 flex-col lg:max-w-6xl">
      <p className="flex items-center gap-2 text-[15px] font-semibold text-ink-2">
        <Icon name="ghost" className="h-5 w-5" />
        Ghost Tour
      </p>
      {/* Task 33: the ghost guide sits in the top gap on a phone (at most 200 px, so the field stays well
          above the fold) and beside the headline from 1024 px. It is the screen's only moving thing. */}
      <div className="flex flex-1 flex-col lg:my-auto lg:grid lg:flex-none lg:grid-cols-[minmax(0,1fr)_440px] lg:items-center lg:gap-12 lg:pb-[8vh]">
      <GhostGuide className="-mb-3 ml-auto w-[min(200px,48vw)] lg:order-2 lg:m-0 lg:w-[440px]" />
      {/* R16.1: the search is the screen. One tap on a suggestion opens the tour. */}
      <section>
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
          // Secondary by design: amber belongs to the search button, which is this screen's one action.
          <Link
            href={tourHref({ ...demo, apt: DEMO.apt })}
            data-ghost-leave
            className="press mt-6 inline-flex min-h-11 items-center gap-2 text-[17px] font-medium text-ink-2 hover:text-ink"
          >
            <Icon name="lantern" className="h-5 w-5 shrink-0" />
            Try the demo tour
            <Icon name="chevron-right" className="h-4 w-4" />
          </Link>
        )}
      </section>
      </div>
    </main>
  );
}
