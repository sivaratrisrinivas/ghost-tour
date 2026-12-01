import Comebacks from "@/components/Comebacks";
import Disclaimer from "@/components/Disclaimer";
import EmptyState from "@/components/EmptyState";
import FlatForm from "@/components/FlatForm";
import GuidedTour, { DeckBar, GuidedEnd } from "@/components/GuidedTour";
import StopCard from "@/components/StopCard";
import SummaryHeader from "@/components/SummaryHeader";
import { Shell } from "@/components/TourMessage";
import { comebacksFor, looseComebacks } from "@/lib/tour/comebacks";
import { loadTour } from "./load-tour";

export default async function TourPage(props: PageProps<"/tour">) {
  const res = await loadTour(await props.searchParams);
  if (!res.ok) return res.view;

  const { tour, bbl, bin, label, apt } = res;
  const { stops } = tour;
  const loose = looseComebacks(tour.comebacks, stops);
  return (
    <Shell>
      <SummaryHeader label={label} bbl={bbl} bin={bin} summary={tour.summary} />
      <FlatForm bbl={bbl} bin={bin} label={label} apt={apt} />
      {tour.flat?.note && (
        <p role="status" className="mt-3 rounded-field bg-surface px-4 py-3 text-[15px] text-ink-2">
          Apt {tour.flat.apt}: {tour.flat.note}
        </p>
      )}

      {stops.length === 0 ? (
        <>
          <EmptyState />
          <Comebacks comebacks={tour.comebacks} />
        </>
      ) : (
        <>
          <p className="mt-6 hidden text-base font-semibold print:block">High-priority stops only.</p>
          {/* R17: one card at a time with JavaScript; the plain list without it. */}
          <GuidedTour bin={bin} stops={stops.map((s) => ({ id: s.ruleId, area: s.area, icon: s.icon }))}>
            <ol className="stop-list mt-6 flex flex-col gap-4">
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
          </GuidedTour>
        </>
      )}
      <Disclaimer />
    </Shell>
  );
}
