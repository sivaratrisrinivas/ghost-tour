import { stopViz } from "@/lib/tour/viz";
import type { StopFacts } from "@/lib/tour/types";

/** R14.3: how much of this stop is still open, at a glance. Decorative; the facts line above says it in words. */
export default function OpenBar({ facts }: { facts: StopFacts }) {
  const { openPct } = stopViz(facts);
  return (
    <div aria-hidden="true" className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-slate-700">
      <div className="bg-sev-high" style={{ width: `${openPct}%` }} />
    </div>
  );
}
