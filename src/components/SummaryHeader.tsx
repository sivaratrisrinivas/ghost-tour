import Link from "next/link";
import Icon from "@/components/Icon";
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
    <header className="flashlight relative">
      <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-amber-300">
        <Icon name="lantern" className="h-4 w-4" />
        Ghost Tour
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-50">{label || "Selected building"}</h1>
      <p className="mt-1 text-sm text-slate-400">
        BBL {bbl} · BIN {bin}
        {summary.hpdOnlineUrl && (
          <>
            {" · "}
            <a href={summary.hpdOnlineUrl} target="_blank" rel="noopener noreferrer" className="text-amber-300 underline underline-offset-4">
              HPD Online
            </a>
          </>
        )}
      </p>

      {summary.notices.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {summary.notices.map((n) => (
            <li key={n} className="rounded-lg border border-amber-300/40 bg-amber-300/10 p-3 text-base text-amber-100">
              {n}
            </li>
          ))}
        </ul>
      )}

      <details className="group mt-4 rounded-xl border border-slate-700 bg-slate-900/80 p-3">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-base font-medium text-slate-100 [&::-webkit-details-marker]:hidden">
          {summary.totalRecords} city {summary.totalRecords === 1 ? "record" : "records"} checked
          <span aria-hidden="true" className="ml-auto text-amber-300 transition-transform group-open:rotate-90 motion-reduce:transition-none">
            ›
          </span>
        </summary>
        <ul className="mt-2 flex flex-col gap-1 text-sm text-slate-300">
          {summary.datasets.map((d) => (
            <li key={d.dataset}>
              <a href={d.pageUrl} target="_blank" rel="noopener noreferrer" className="text-amber-300 underline underline-offset-4">
                {d.name}
              </a>
              {d.ok ? `: ${d.count}` : ": not loaded"}
              {d.asOf && ` · records as of ${d.asOf}`}
            </li>
          ))}
        </ul>
        {summary.stops.length > 0 && (
          <ul className="mt-3 flex flex-col gap-1 border-t border-slate-700 pt-2 text-sm text-slate-300">
            {summary.stops.map((s) => (
              <li key={s.ruleId}>
                {s.area}: {s.count} {s.count === 1 ? "record" : "records"}
              </li>
            ))}
          </ul>
        )}
      </details>
    </header>
  );
}
