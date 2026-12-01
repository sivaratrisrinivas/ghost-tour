import { DISCLAIMER, OLD_VIOLATIONS_NOTE } from "@/lib/tour/summary";

/** R5.6, R5.7. */
export default function Disclaimer() {
  return (
    <footer className="mt-8 flex flex-col gap-2 border-t border-slate-700 pt-4 text-sm text-slate-400">
      <p>{OLD_VIOLATIONS_NOTE}</p>
      <p>{DISCLAIMER}</p>
    </footer>
  );
}
