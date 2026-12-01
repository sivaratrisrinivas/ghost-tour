import { stopViz } from "@/lib/tour/viz";
import type { StopFacts } from "@/lib/tour/types";

/**
 * R14.3: open vs not-open bar, and the oldest open record on the line from the first record to today.
 * Draws stopViz(facts) only. The shapes are aria-hidden; the caption carries the same facts as text.
 */
export default function OpenBar({ facts }: { facts: StopFacts }) {
  const v = stopViz(facts);
  return (
    <figure className="mt-3">
      <div aria-hidden="true" className="flex h-2 overflow-hidden rounded-full bg-slate-700">
        <div className="bg-sev-high" style={{ width: `${v.openPct}%` }} />
      </div>
      <figcaption className="mt-1 text-sm text-slate-300">{v.caption}</figcaption>
      {v.oldestOpen && (
        <div className="mt-2">
          <div aria-hidden="true" className="relative h-4">
            <div className="absolute inset-x-0 top-1/2 h-px bg-slate-600" />
            <div className="absolute top-1/2 right-0 h-2.5 w-px -translate-y-1/2 bg-slate-400" />
            <div
              className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sev-high ring-2 ring-slate-900"
              style={{ left: `${v.oldestOpen.pct}%` }}
            />
          </div>
          <div className="flex justify-between text-sm text-slate-400">
            <span aria-hidden="true">{v.startLabel}</span>
            <span className="font-medium text-sev-high-ink">{v.oldestOpen.label}</span>
            <span aria-hidden="true">today</span>
          </div>
        </div>
      )}
    </figure>
  );
}
