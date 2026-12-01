import EvidenceList from "@/components/EvidenceList";
import { GuidedStop } from "@/components/GuidedTour";
import { stopDomId } from "@/lib/tour/progress";
import Icon from "@/components/Icon";
import type { Stop } from "@/lib/tour/types";

const SEVERITY: Record<Stop["severity"], { label: string; badge: string; edge: string }> = {
  high: { label: "High priority", badge: "bg-rose-400/15 text-rose-200 ring-rose-300/30", edge: "border-l-rose-300/70" },
  medium: { label: "Medium priority", badge: "bg-amber-300/15 text-amber-200 ring-amber-300/30", edge: "border-l-amber-300/70" },
  low: { label: "Low priority", badge: "bg-slate-400/15 text-slate-200 ring-slate-300/30", edge: "border-l-slate-400/70" },
};

/** R5.1, R5.2. Renders a validated Stop; computes nothing itself. */
export default function StopCard({
  stop,
  n,
  total,
  building,
}: {
  stop: Stop;
  n: number;
  total: number;
  building: { bbl: string; bin: string; label: string; apt: string | null };
}) {
  const sev = SEVERITY[stop.severity];
  const head = (
    <>
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-1.5 text-slate-400">
          <Icon name="ghost" className="h-4 w-4" />
          Stop {n} of {total}
        </span>
        <span className={`rounded-full px-2 py-0.5 font-medium ring-1 ${sev.badge}`}>{sev.label}</span>
      </div>
      <h2 tabIndex={-1} className="mt-2 flex items-center gap-2 text-xl font-bold text-slate-50 focus:outline-none">
        <Icon name={stop.icon} className="h-6 w-6 shrink-0 text-amber-300" />
        {stop.area}
      </h2>
    </>
  );
  const body = (
    <>
      {stop.scope && (
        <p className="mt-1 text-sm font-medium text-amber-200">
          {stop.scope}
          {building.apt ? ` · Apt ${building.apt}` : ""}
        </p>
      )}
      <p className="mt-1 text-base text-slate-300">{stop.factsLine}</p>
      <dl className="mt-3 flex flex-col gap-3">
        <div className="rounded-lg bg-slate-800/60 p-3">
          <dt className="text-sm font-semibold uppercase tracking-wide text-amber-300">Look</dt>
          <dd className="mt-1 text-base text-slate-100">{stop.look}</dd>
        </div>
        <div className="rounded-lg bg-slate-800/60 p-3">
          <dt className="text-sm font-semibold uppercase tracking-wide text-amber-300">Ask</dt>
          <dd className="mt-1 text-base text-slate-100">{stop.ask}</dd>
        </div>
      </dl>
      <EvidenceList evidence={stop.evidence} ruleId={stop.ruleId} building={building} />
    </>
  );
  return (
    <li
      id={stopDomId(stop.ruleId)}
      data-severity={stop.severity}
      className={`scroll-mt-4 rounded-xl border border-l-4 border-slate-700 ${sev.edge} bg-slate-900/80 p-4 shadow-lg shadow-black/30`}
    >
      <GuidedStop id={stop.ruleId} area={stop.area} head={head} body={body} />
    </li>
  );
}
