import Card from "@/components/Card";
import EvidenceList from "@/components/EvidenceList";
import { GuidedStop } from "@/components/GuidedTour";
import Icon from "@/components/Icon";
import OpenBar from "@/components/OpenBar";
import ReadAloud from "@/components/ReadAloud";
import { stopDomId } from "@/lib/tour/progress";
import type { Stop } from "@/lib/tour/types";

const SEVERITY: Record<Stop["severity"], { label: string; badge: string; title: string; icon: string }> = {
  high: {
    label: "High priority",
    badge: "bg-sev-high/15 text-sev-high-ink ring-sev-high/40",
    title: "text-2xl",
    icon: "h-8 w-8 text-sev-high",
  },
  medium: {
    label: "Medium priority",
    badge: "bg-sev-medium/15 text-sev-medium-ink ring-sev-medium/30",
    title: "text-xl",
    icon: "h-6 w-6 text-amber-300",
  },
  low: { label: "Low priority", badge: "bg-sev-low/15 text-sev-low-ink ring-sev-low/30", title: "text-xl", icon: "h-6 w-6 text-slate-300" },
};

/** R5.1, R5.2, R13.2. Renders a validated Stop; computes nothing itself. */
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
        <span className="text-slate-400">
          Stop {n} of {total}
        </span>
        <span className={`rounded-full px-2 py-0.5 font-medium ring-1 ${sev.badge}`}>{sev.label}</span>
      </div>
      <h2 tabIndex={-1} className={`mt-2 flex items-center gap-2 font-bold text-slate-50 focus:outline-none ${sev.title}`}>
        <Icon name={stop.icon} className={`shrink-0 ${sev.icon}`} />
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
      <OpenBar facts={stop.facts} />
      <dl className="mt-3 flex flex-col gap-3">
        {(["Look", "Ask"] as const).map((k) => (
          <div key={k} className="rounded-lg bg-slate-800/60 p-3">
            <dt className="text-sm font-semibold uppercase tracking-wide text-amber-300">{k}</dt>
            <dd className="mt-1 text-base text-slate-100">{k === "Look" ? stop.look : stop.ask}</dd>
          </div>
        ))}
      </dl>
      <ReadAloud area={stop.area} look={stop.look} ask={stop.ask} />
      <EvidenceList evidence={stop.evidence} ruleId={stop.ruleId} building={building} />
    </>
  );
  return (
    <Card as="li" tone={stop.severity} id={stopDomId(stop.ruleId)} data-severity={stop.severity} className="stop-card scroll-mt-4">
      <GuidedStop id={stop.ruleId} area={stop.area} head={head} body={body} />
    </Card>
  );
}
