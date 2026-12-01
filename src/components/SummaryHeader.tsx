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
      <h1 className="text-2xl font-bold text-slate-50">{label || "Selected building"}</h1>
      <p className="mt-1 text-sm text-slate-400">
        BBL {bbl} · BIN {bin}
        {summary.hpdOnlineUrl && (
          <>
            {" · "}
            <a href={summary.hpdOnlineUrl} target="_blank" rel="noopener noreferrer" className="text-amber-300 underline">
              HPD Online
            </a>
          </>
        )}
      </p>

      {summary.notices.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {summary.notices.map((n) => (
            <li key={n} className="rounded border border-amber-400/40 p-2 text-base text-amber-200">
              {n}
            </li>
          ))}
        </ul>
      )}

      <details className="mt-4 rounded-lg border border-slate-700 bg-slate-900 p-3">
        <summary className="cursor-pointer text-base font-medium text-slate-100">
          {summary.totalRecords} city {summary.totalRecords === 1 ? "record" : "records"} checked
        </summary>
        <ul className="mt-2 flex flex-col gap-1 text-sm text-slate-300">
          {summary.datasets.map((d) => (
            <li key={d.dataset}>
              <a href={d.pageUrl} target="_blank" rel="noopener noreferrer" className="text-amber-300 underline">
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
