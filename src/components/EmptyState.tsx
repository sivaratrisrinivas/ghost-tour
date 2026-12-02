import Image from "next/image";
import { BASICS, BASICS_HEADING, BASICS_LABEL } from "@/lib/tour/basics";

/** R14.5: the ghost guide with its lantern up, searching, nothing found (task 33). Decorative. */
function EmptyIllustration() {
  return <Image src="/ghost-searching.png" alt="" aria-hidden="true" width={560} height={560} sizes="128px" className="-ml-3 h-32 w-32" />;
}

/** R5.8, R4.6. Shown when no rule produced a stop. */
export default function EmptyState() {
  return (
    <section aria-labelledby="basics-heading" className="lantern-light mt-6 rounded-card lg:mt-0 bg-surface p-card ring-1 ring-white/[0.06]">
      <EmptyIllustration />
      <h2 id="basics-heading" className="title-lg mt-4">
        {BASICS_HEADING}
      </h2>
      <p className="mt-2 text-[15px] text-ink-2">{BASICS_LABEL}</p>
      <ul className="mt-6 flex flex-col gap-5">
        {BASICS.map((b) => (
          <li key={b.area}>
            <p className="eyebrow text-ink-3">{b.area}</p>
            <p className="mt-1.5 text-[17px] leading-snug text-ink">{b.check}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
