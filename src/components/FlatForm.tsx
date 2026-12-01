import Form from "next/form";

/**
 * R9.2, R12.6: optional unit input. next/form is a GET form: with JavaScript it navigates
 * client-side (no full reload), without it the browser submits it the usual way. Either way the
 * result is a plain ?apt= URL, and the flat stop is built and validated on the server.
 */
export default function FlatForm({ bbl, bin, label, apt }: { bbl: string; bin: string; label: string; apt: string | null }) {
  return (
    <Form action="/tour" scroll={false} data-print="hide" className="mt-4 flex items-center gap-2">
      <input type="hidden" name="bbl" value={bbl} />
      <input type="hidden" name="bin" value={bin} />
      <input type="hidden" name="label" value={label} />
      <label htmlFor="apt" className="shrink-0 text-base text-slate-300">
        Flat <span className="sr-only">you are viewing (optional)</span>
      </label>
      <input
        id="apt"
        name="apt"
        type="text"
        inputMode="text"
        autoComplete="off"
        autoCapitalize="characters"
        maxLength={12}
        enterKeyHint="go"
        placeholder="optional, e.g. 4B"
        defaultValue={apt ?? ""}
        className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-lg text-slate-50 placeholder:text-slate-400 focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-300/40"
      />
      <button type="submit" className="press min-h-11 rounded-lg border border-amber-300/60 px-4 py-2 text-base font-semibold text-amber-200 hover:border-amber-300">
        Show
      </button>
    </Form>
  );
}
