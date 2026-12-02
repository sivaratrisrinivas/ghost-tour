import Card from "@/components/Card";
import Comebacks from "@/components/Comebacks";
import EvidenceList from "@/components/EvidenceList";
import { GuidedStop } from "@/components/GuidedTour";
import Icon from "@/components/Icon";
import OpenBar from "@/components/OpenBar";
import ReadAloud from "@/components/ReadAloud";
import type { Comeback } from "@/lib/tour/comebacks";
import type { Stop } from "@/lib/tour/types";

const SEVERITY: Record<Stop["severity"], { label: string; ink: string }> = {
  high: { label: "High priority", ink: "text-sev-high" },
  medium: { label: "Medium priority", ink: "text-sev-medium" },
  low: { label: "Low priority", ink: "text-sev-low" },
};

/** R5.1, R5.2, R13.2, R17.2: one deck card, holding the stop and what to say back. Renders a validated Stop; computes nothing. */
export default function StopCard({
  stop,
  n,
  total,
  comebacks,
  building,
}: {
  stop: Stop;
  n: number;
  total: number;
  comebacks: Comeback[];
  building: { bbl: string; bin: string; label: string; apt: string | null };
}) {
  const sev = SEVERITY[stop.severity];
  return (
    <GuidedStop id={stop.ruleId} severity={stop.severity}>
      <Card tone={stop.severity} data-severity={stop.severity} className="lantern-light">
        <div className="flex items-center gap-2">
          <p className={`eyebrow flex items-center gap-1.5 ${sev.ink}`}>
            <Icon name={stop.icon} className="h-4 w-4" />
            {sev.label}
          </p>
          <p className="ml-auto text-[13px] font-medium text-ink-3">
            Stop {n} of {total}
          </p>
        </div>
        <h2 tabIndex={-1} className="title-lg mt-3 focus:outline-none">
          {stop.area}
        </h2>
        {stop.scope && (
          <p className="mt-1 text-[15px] font-medium text-proof">
            {stop.scope}
            {building.apt ? ` · Apt ${building.apt}` : ""}
          </p>
        )}
        <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{stop.factsLine}</p>
        <OpenBar facts={stop.facts} />

        <dl className="mt-7 flex flex-col gap-6">
          {(["Look", "Ask"] as const).map((k) => (
            <div key={k}>
              <dt className="eyebrow text-ink-3">{k}</dt>
              <dd className="mt-1.5 text-[20px] leading-snug text-ink">{k === "Look" ? stop.look : stop.ask}</dd>
            </div>
          ))}
        </dl>
        <ReadAloud area={stop.area} look={stop.look} ask={stop.ask} />

        {/* The rule separates the card's instruction (Look/Ask) from its supporting material. Without
            it "Read this stop" and the broker section read as a continuation of the Ask line. */}
        <div className="mt-5 border-t border-hairline pt-5">
          <Comebacks comebacks={comebacks} className="" />
          <EvidenceList evidence={stop.evidence} ruleId={stop.ruleId} building={building} />
        </div>
      </Card>
    </GuidedStop>
  );
}
