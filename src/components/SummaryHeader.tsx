import Link from "next/link";
import Icon from "@/components/Icon";
import TextLink from "@/components/TextLink";
import type { TourSummary } from "@/lib/tour/summary";

/** R5.4, R5.5, R2.5, R2.6. Renders TourSummary; computes nothing itself. */
export default function SummaryHeader({
  label,
  bbl,
  bin,
  summary,
}: {
  label: string;
  bbl: string;
  bin: string;
  summary: TourSummary;
}) {
  return (
    <header>
      <Link href="/" className="press -ml-1 inline-flex min-h-11 items-center gap-1 text-[17px] text-ink-2 hover:text-ink" data-print="hide">
        <Icon name="chevron-left" className="h-5 w-5" />
        Search
      </Link>
      <h1 className="title-lg mt-2">{label || "Selected building"}</h1>
      {summary.notices.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1">
          {summary.notices.map((n) => (
            <li key={n} className="flex gap-2 text-[15px] leading-snug text-ink">
              {/* A marker, not an accent: amber is reserved for the one action per screen. */}
              <span aria-hidden="true" className="mt-[0.45em] h-1.5 w-1.5 shrink-0 rounded-full bg-ink-3" />
              {n}
            </li>
          ))}
        </ul>
      )}

      <details className="group mt-1">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[15px] text-ink-2 hover:text-ink [&::-webkit-details-marker]:hidden">
          {summary.totalRecords} city {summary.totalRecords === 1 ? "record" : "records"} checked
          <Icon name="chevron-down" className="h-4 w-4 text-ink-3 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" />
        </summary>
        <div className="mt-1 rounded-field bg-surface px-4 py-3 text-[13px] text-ink-2">
          <p className="text-ink-3">
            BBL {bbl} · BIN {bin}
            {summary.hpdOnlineUrl && (
              <>
                {" · "}
                <TextLink href={summary.hpdOnlineUrl} external>
                  HPD Online
                </TextLink>
              </>
            )}
          </p>
          <ul className="mt-2 flex flex-col gap-1">
            {summary.datasets.map((d) => (
              <li key={d.dataset}>
                <TextLink href={d.pageUrl} external>
                  {d.name}
                </TextLink>
                {d.ok ? `: ${d.count}` : ": not loaded"}
                {d.asOf && ` · records as of ${d.asOf}`}
              </li>
            ))}
          </ul>
          {summary.stops.length > 0 && (
            <ul className="mt-3 flex flex-col gap-1 border-t border-hairline pt-2">
              {summary.stops.map((s) => (
                <li key={s.ruleId}>
                  {s.area}: {s.count} {s.count === 1 ? "record" : "records"}
                </li>
              ))}
            </ul>
          )}
        </div>
      </details>
    </header>
  );
}
