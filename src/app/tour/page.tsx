import Comebacks from "@/components/Comebacks";
import Disclaimer from "@/components/Disclaimer";
import EmptyState from "@/components/EmptyState";
import FlatForm from "@/components/FlatForm";
import GuidedTour, { DeckBar, DeckNav, GuidedEnd } from "@/components/GuidedTour";
import StopCard from "@/components/StopCard";
import SummaryHeader from "@/components/SummaryHeader";
import { Shell } from "@/components/TourMessage";
import { comebacksFor, looseComebacks } from "@/lib/tour/comebacks";
import { loadTour } from "./load-tour";

/** R18.1: phone = one column; lg = sticky sidebar (building, apt, stop navigator) beside the card column. */
function Layout({ aside, children }: { aside: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,320px)_minmax(0,680px)] lg:items-start lg:justify-center lg:gap-14">
      <aside className="lg:sticky lg:top-12">{aside}</aside>
      <div className="min-w-0">
        {children}
        <Disclaimer />
      </div>
    </div>
  );
}

export default async function TourPage(props: PageProps<"/tour">) {
  const res = await loadTour(await props.searchParams);
  if (!res.ok) return res.view;

  const { tour, bbl, bin, label, apt } = res;
  const { stops } = tour;
  const loose = looseComebacks(tour.comebacks, stops);
  const head = (
    <>
      <SummaryHeader label={label} bbl={bbl} bin={bin} summary={tour.summary} />
      <FlatForm bbl={bbl} bin={bin} label={label} apt={apt} />
      {tour.flat?.note && (
        <p role="status" className="mt-3 rounded-field bg-surface px-4 py-3 text-[15px] text-ink-2">
          Apt {tour.flat.apt}: {tour.flat.note}
        </p>
      )}
    </>
  );

  if (stops.length === 0) {
    return (
      <Shell wide>
        <Layout aside={head}>
          <EmptyState />
          <Comebacks comebacks={tour.comebacks} />
        </Layout>
      </Shell>
    );
  }

  return (
    <Shell wide>
      {/* R17: one card at a time with JavaScript; the plain list without it. */}
      <GuidedTour bin={bin} stops={stops.map((s) => ({ id: s.ruleId, area: s.area, icon: s.icon }))}>
        <Layout
          aside={
            <>
              {head}
              <DeckNav />
            </>
          }
        >
          <p className="mt-6 hidden text-base font-semibold print:block">High-priority stops only.</p>
          <div id="deck" className="scroll-mt-4">
            <ol className="stop-list mt-6 flex flex-col gap-4 lg:mt-0">
              {stops.map((s, i) => (
                <StopCard
                  key={s.ruleId}
                  stop={s}
                  n={i + 1}
                  total={stops.length}
                  comebacks={comebacksFor(tour.comebacks, s.ruleId)}
                  building={{ bbl, bin, label, apt }}
                />
              ))}
            </ol>
            <GuidedEnd>
              <Comebacks comebacks={loose} heading="If the broker says anything else" />
            </GuidedEnd>
            <DeckBar />
          </div>
        </Layout>
      </GuidedTour>
    </Shell>
  );
}
