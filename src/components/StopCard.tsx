import EvidenceList from "@/components/EvidenceList";
import type { Stop } from "@/lib/tour/types";

const SEVERITY_LABEL: Record<Stop["severity"], string> = { high: "High", medium: "Medium", low: "Low" };

/** R5.1, R5.2. Renders a validated Stop; computes nothing itself. */
export default function StopCard({ stop, n, total }: { stop: Stop; n: number; total: number }) {
  return (
    <li className="rounded-lg border border-slate-700 bg-slate-900 p-4">
      <p className="text-sm text-slate-400">
        Stop {n} of {total} · {SEVERITY_LABEL[stop.severity]} priority
      </p>
      <h2 className="mt-1 text-xl font-bold text-slate-50">{stop.area}</h2>
      <p className="mt-1 text-base text-slate-300">{stop.factsLine}</p>
      <p className="mt-3 text-base text-slate-100">
        <span className="font-semibold text-amber-300">Look: </span>
        {stop.look}
      </p>
      <p className="mt-2 text-base text-slate-100">
        <span className="font-semibold text-amber-300">Ask: </span>
        {stop.ask}
      </p>
      <EvidenceList evidence={stop.evidence} />
    </li>
  );
}
