import Disclosure from "@/components/Disclosure";
import Icon from "@/components/Icon";
import TextLink from "@/components/TextLink";
import type { Comeback } from "@/lib/tour/comebacks";

/** R11. One disclosure per broker line, so a tap reveals the reply without JavaScript. Renders only. */
export default function Comebacks({ comebacks }: { comebacks: Comeback[] }) {
  if (comebacks.length === 0) return null;
  return (
    <section aria-labelledby="comebacks-heading" data-print="hide" className="mt-8">
      <h2 id="comebacks-heading" className="scroll-mt-4 flex items-center gap-2 text-xl font-bold text-slate-50">
        <Icon name="lantern" className="h-6 w-6 shrink-0 text-amber-300" />
        If the broker says…
      </h2>
      <p className="mt-1 text-sm text-slate-400">Tap a line for a polite question you can read out, backed by the records.</p>
      <ul className="mt-3 flex flex-col gap-2">
        {comebacks.map((c) => (
          <li key={c.id}>
            <Disclosure summary={<>“{c.line}”</>}>
              <p className="mt-1 rounded-lg bg-slate-800/60 p-3 text-base text-slate-100">{c.reply}</p>
              {c.proof && (
                <p className="mt-2 text-sm text-slate-400">
                  From: {c.stopArea} ·{" "}
                  <TextLink href={c.proof.url} external>
                    {c.proof.label}
                  </TextLink>
                </p>
              )}
            </Disclosure>
          </li>
        ))}
      </ul>
    </section>
  );
}
