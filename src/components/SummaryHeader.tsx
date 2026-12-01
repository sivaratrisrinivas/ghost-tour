import Link from "next/link";
import Disclosure from "@/components/Disclosure";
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
    <header className="flashlight relative">
      <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-amber-300">
        <Icon name="lantern" className="h-4 w-4" />
        Ghost Tour
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-50">{label || "Selected building"}</h1>
      {summary.notices.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {summary.notices.map((n) => (
            <li key={n} className="rounded-lg border border-amber-300/40 bg-amber-300/10 p-3 text-base text-amber-100">
              {n}
            </li>
          ))}
        </ul>
      )}

      <Disclosure className="mt-4" summary={<>{summary.totalRecords} city {summary.totalRecords === 1 ? "record" : "records"} checked</>}>
        <p className="mt-1 text-sm text-slate-400">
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
        <ul className="mt-2 flex flex-col gap-1 text-sm text-slate-300">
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
          <ul className="mt-3 flex flex-col gap-1 border-t border-slate-700 pt-2 text-sm text-slate-300">
            {summary.stops.map((s) => (
              <li key={s.ruleId}>
                {s.area}: {s.count} {s.count === 1 ? "record" : "records"}
              </li>
            ))}
          </ul>
        )}
      </Disclosure>
    </header>
  );
}
