import Link from "next/link";
import Disclaimer from "@/components/Disclaimer";
import { EvidenceItem } from "@/components/EvidenceList";
import Icon from "@/components/Icon";
import TourMessage, { Shell } from "@/components/TourMessage";
import { evidencePage, parsePage } from "@/lib/tour/evidence-pages";
import { recordsHref, tourHref } from "@/lib/tour/href";
import { loadTour, one } from "../load-tour";

/** Every evidence record behind one stop, in pages (R5.3 "show all N"). Kept off the tour screen to keep it light. */
export default async function RecordsPage(props: PageProps<"/tour/records">) {
  const sp = await props.searchParams;
  const res = await loadTour(sp);
  if (!res.ok) return res.view;

  const { tour, bbl, bin, label, apt } = res;
  const b = { bbl, bin, label, apt };
  const ruleId = one(sp.stop);
  const stop = tour.stops.find((s) => s.ruleId === ruleId);
  if (!stop) {
    return <TourMessage title="That stop isn't on this tour" body="The records for this stop are no longer in the city data, or the link is wrong." retryHref={tourHref(b)} />;
  }

  const pg = evidencePage(stop.evidence, parsePage(one(sp.page)));
  return (
    <Shell>
      <Link href={tourHref(b)} className="text-base text-amber-300 underline underline-offset-4">
        ← Back to the tour
      </Link>
      <h1 className="mt-4 flex items-center gap-2 text-2xl font-bold text-slate-50">
        <Icon name={stop.icon} className="h-6 w-6 shrink-0 text-amber-300" />
        {stop.area}
      </h1>
      <p className="mt-1 text-base text-slate-300">
        {label || "Selected building"}
        {stop.scope && apt ? ` · Apt ${apt}` : ""}
      </p>
      {stop.scope && <p className="mt-1 text-sm font-medium text-amber-200">{stop.scope}</p>}
      <p className="mt-1 text-sm text-slate-400">{pg.rangeLine}</p>

      <ul className="mt-4 rounded-xl border border-slate-700 bg-slate-900/80 px-4">
        {pg.items.map((r) => (
          <EvidenceItem key={`${r.dataset}:${r.id}`} r={r} />
        ))}
      </ul>

      {pg.pages > 1 && (
        <nav aria-label="Record pages" className="mt-4 flex justify-between text-lg">
          {pg.page > 1 ? (
            <Link href={recordsHref(b, stop.ruleId, pg.page - 1)} className="text-amber-300 underline underline-offset-4">
              ← Newer
            </Link>
          ) : (
            <span />
          )}
          {pg.page < pg.pages && (
            <Link href={recordsHref(b, stop.ruleId, pg.page + 1)} className="text-amber-300 underline underline-offset-4">
              Older →
            </Link>
          )}
        </nav>
      )}
      <Disclaimer />
    </Shell>
  );
}
