import Disclaimer from "@/components/Disclaimer";
import EmptyState from "@/components/EmptyState";
import StopCard from "@/components/StopCard";
import SummaryHeader from "@/components/SummaryHeader";
import { Shell } from "@/components/TourMessage";
import { loadTour } from "./load-tour";

export default async function TourPage(props: PageProps<"/tour">) {
  const res = await loadTour(await props.searchParams);
  if (!res.ok) return res.view;

  const { tour, bbl, bin, label } = res;
  const { stops } = tour;
  return (
    <Shell>
      <SummaryHeader label={label} bbl={bbl} bin={bin} summary={tour.summary} />

      {stops.length === 0 ? (
        <EmptyState />
      ) : (
        <ol className="mt-6 flex flex-col gap-4">
          {stops.map((s, i) => (
            <StopCard key={s.ruleId} stop={s} n={i + 1} total={stops.length} building={{ bbl, bin, label }} />
          ))}
        </ol>
      )}
      <Disclaimer />
    </Shell>
  );
}
