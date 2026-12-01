import Comebacks from "@/components/Comebacks";
import Disclaimer from "@/components/Disclaimer";
import EmptyState from "@/components/EmptyState";
import FlatForm from "@/components/FlatForm";
import GuidedTour, { ProgressBar } from "@/components/GuidedTour";
import StopCard from "@/components/StopCard";
import SummaryHeader from "@/components/SummaryHeader";
import TextLink from "@/components/TextLink";
import { Shell } from "@/components/TourMessage";
import { loadTour } from "./load-tour";

export default async function TourPage(props: PageProps<"/tour">) {
  const res = await loadTour(await props.searchParams);
  if (!res.ok) return res.view;

  const { tour, bbl, bin, label, apt } = res;
  const { stops } = tour;
  return (
    <Shell>
      <SummaryHeader label={label} bbl={bbl} bin={bin} summary={tour.summary} />
      <FlatForm bbl={bbl} bin={bin} label={label} apt={apt} />
      {tour.flat?.note && (
        <p role="status" className="mt-3 rounded-lg border border-slate-600 bg-slate-800/60 p-3 text-base text-slate-200">
          Apt {tour.flat.apt}: {tour.flat.note}
        </p>
      )}

      {stops.length > 0 && (
        <TextLink href="#comebacks-heading" tap className="mt-4 text-base">
          Broker brushing it off? Jump to what to say ↓
        </TextLink>
      )}

      {stops.length === 0 ? (
        <EmptyState />
      ) : (
        <GuidedTour bin={bin} order={stops.map((s) => s.ruleId)}>
          <ol className="stop-list mt-6 flex flex-col gap-4">
            {stops.map((s, i) => (
              <StopCard key={s.ruleId} stop={s} n={i + 1} total={stops.length} building={{ bbl, bin, label, apt }} />
            ))}
          </ol>
          <ProgressBar />
        </GuidedTour>
      )}
      <Comebacks comebacks={tour.comebacks} />
      <Disclaimer />
    </Shell>
  );
}
