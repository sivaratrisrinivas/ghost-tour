import Disclaimer from "@/components/Disclaimer";
import { EvidenceItem } from "@/components/EvidenceList";
import Link from "next/link";
import Icon from "@/components/Icon";
import TextLink from "@/components/TextLink";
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
      <Link href={tourHref(b)} className="press -ml-1 inline-flex min-h-11 items-center gap-1 text-[17px] text-ink-2 hover:text-ink">
        <Icon name="chevron-left" className="h-5 w-5" />
        Tour
      </Link>
      <h1 className="title-lg mt-2">{stop.area}</h1>
      <p className="mt-2 text-[15px] text-ink-2">
        {label || "Selected building"}
        {stop.scope && apt ? ` · Apt ${apt}` : ""}
      </p>
      {stop.scope && <p className="mt-1 text-[15px] font-medium text-proof">{stop.scope}</p>}
      <p className="mt-1 text-[13px] text-ink-3">{pg.rangeLine}</p>

      <ul className="mt-5 rounded-card bg-surface px-5 ring-1 ring-white/[0.06]">
        {pg.items.map((r) => (
          <EvidenceItem key={`${r.dataset}:${r.id}`} r={r} />
        ))}
      </ul>

      {pg.pages > 1 && (
        <nav aria-label="Record pages" className="mt-4 flex justify-between text-[17px]">
          {pg.page > 1 ? (
            <TextLink href={recordsHref(b, stop.ruleId, pg.page - 1)} tap>
              ← Newer
            </TextLink>
          ) : (
            <span />
          )}
          {pg.page < pg.pages && (
            <TextLink href={recordsHref(b, stop.ruleId, pg.page + 1)} tap>
              Older →
            </TextLink>
          )}
        </nav>
      )}
      <Disclaimer />
    </Shell>
  );
}
