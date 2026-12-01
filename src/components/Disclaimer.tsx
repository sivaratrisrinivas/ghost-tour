import { DISCLAIMER, OLD_VIOLATIONS_NOTE } from "@/lib/tour/summary";

/** R5.6, R5.7. On every tour, under the deck. */
export default function Disclaimer() {
  return (
    <footer className="mt-10 flex flex-col gap-2 text-[13px] leading-relaxed text-ink-3">
      <p>{OLD_VIOLATIONS_NOTE}</p>
      <p>{DISCLAIMER}</p>
    </footer>
  );
}
