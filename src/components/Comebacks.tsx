import Icon from "@/components/Icon";
import type { Comeback } from "@/lib/tour/comebacks";

/** R11. One <details> per broker line, so a tap reveals the reply without JavaScript. Renders only. */
export default function Comebacks({ comebacks }: { comebacks: Comeback[] }) {
  if (comebacks.length === 0) return null;
  return (
    <section aria-labelledby="comebacks-heading" className="mt-8">
      <h2 id="comebacks-heading" className="scroll-mt-4 flex items-center gap-2 text-xl font-bold text-slate-50">
        <Icon name="lantern" className="h-6 w-6 shrink-0 text-amber-300" />
        If the broker says…
      </h2>
      <p className="mt-1 text-sm text-slate-400">Tap a line for a polite question you can read out, backed by the records.</p>
      <ul className="mt-3 flex flex-col gap-2">
        {comebacks.map((c) => (
          <li key={c.id}>
            <details className="group rounded-xl border border-slate-700 bg-slate-900/80 p-3">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-base font-medium text-slate-100 [&::-webkit-details-marker]:hidden">
                “{c.line}”
                <span aria-hidden="true" className="ml-auto text-amber-300 transition-transform group-open:rotate-90 motion-reduce:transition-none">
                  ›
                </span>
              </summary>
              <p className="mt-2 rounded-lg bg-slate-800/60 p-3 text-base text-slate-100">{c.reply}</p>
              {c.proof && (
                <p className="mt-2 text-sm text-slate-400">
                  From: {c.stopArea} ·{" "}
                  <a href={c.proof.url} target="_blank" rel="noopener noreferrer" className="text-amber-300 underline underline-offset-4">
                    {c.proof.label}
                  </a>
                </p>
              )}
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
