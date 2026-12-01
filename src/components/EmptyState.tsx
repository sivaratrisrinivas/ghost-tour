import Icon from "@/components/Icon";
import { BASICS, BASICS_HEADING, BASICS_LABEL } from "@/lib/tour/basics";

/** R5.8, R4.6. Shown when no rule produced a stop. */
export default function EmptyState() {
  return (
    <section aria-labelledby="basics-heading" className="mt-6">
      <h2 id="basics-heading" className="flex items-center gap-2 text-xl font-bold text-slate-50">
        <Icon name="ghost" className="ghost-float h-7 w-7 shrink-0 text-slate-300" />
        {BASICS_HEADING}
      </h2>
      <p className="mt-2 rounded-lg border border-slate-600 bg-slate-800/60 p-3 text-sm text-slate-300">{BASICS_LABEL}</p>
      <ul className="mt-4 flex flex-col gap-3">
        {BASICS.map((b) => (
          <li key={b.area} className="rounded-xl border border-slate-700 bg-slate-900/80 p-4">
            <p className="text-base font-semibold text-amber-300">{b.area}</p>
            <p className="mt-1 text-base text-slate-100">{b.check}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
