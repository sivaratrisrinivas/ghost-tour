import Disclosure from "@/components/Disclosure";
import TextLink from "@/components/TextLink";
import type { Comeback } from "@/lib/tour/comebacks";

/**
 * R11, R17.2. The broker lines for one card. One disclosure per line, so a tap reveals the reply
 * without JavaScript. Renders only.
 */
export default function Comebacks({ comebacks, heading = "If the broker says", className = "mt-8" }: { comebacks: Comeback[]; heading?: string; className?: string }) {
  if (comebacks.length === 0) return null;
  return (
    <section data-print="hide" className={className}>
      <h3 className="eyebrow text-ink-3">{heading}</h3>
      <ul className="mt-2 flex flex-col gap-2">
        {comebacks.map((c) => (
          <li key={c.id}>
            <Disclosure summary={<span className="italic">“{c.line}”</span>}>
              <p className="text-[17px] leading-snug text-ink">{c.reply}</p>
              {c.proof && (
                <p className="mt-2 text-[13px] text-ink-3">
                  Show them:{" "}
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
