import { BASICS, BASICS_HEADING, BASICS_LABEL } from "@/lib/tour/basics";

/** R5.8, R4.6. Shown when no rule produced a stop. */
export default function EmptyState() {
  return (
    <section aria-labelledby="basics-heading" className="mt-6">
      <h2 id="basics-heading" className="text-xl font-bold text-slate-50">
        {BASICS_HEADING}
      </h2>
      <p className="mt-2 rounded border border-slate-600 p-2 text-sm text-slate-300">{BASICS_LABEL}</p>
      <ul className="mt-4 flex flex-col gap-3">
        {BASICS.map((b) => (
          <li key={b.area} className="rounded-lg border border-slate-700 bg-slate-900 p-4">
            <p className="text-base font-semibold text-amber-300">{b.area}</p>
            <p className="mt-1 text-base text-slate-100">{b.check}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
