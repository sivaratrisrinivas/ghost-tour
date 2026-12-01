import Form from "next/form";

/**
 * R9.2, R12.6: optional unit input. next/form is a GET form: with JavaScript it navigates
 * client-side (no full reload), without it the browser submits it the usual way. Either way the
 * result is a plain ?apt= URL, and the flat stop is built and validated on the server.
 */
export default function FlatForm({ bbl, bin, label, apt }: { bbl: string; bin: string; label: string; apt: string | null }) {
  return (
    <Form action="/tour" scroll={false} className="mt-4 rounded-xl border border-slate-700 bg-slate-900/80 p-3">
      <input type="hidden" name="bbl" value={bbl} />
      <input type="hidden" name="bin" value={bin} />
      <input type="hidden" name="label" value={label} />
      <label htmlFor="apt" className="block text-base font-medium text-slate-100">
        Which flat are you viewing? <span className="text-sm font-normal text-slate-400">(optional)</span>
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="apt"
          name="apt"
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCapitalize="characters"
          maxLength={12}
          enterKeyHint="go"
          placeholder="e.g. 4B"
          defaultValue={apt ?? ""}
          // Ready to type when no flat is chosen yet; never steals focus from a tour that has one.
          autoFocus={!apt}
          className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-lg text-slate-50 placeholder:text-slate-400 focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-300/40"
        />
        <button type="submit" className="press min-h-11 rounded-lg bg-amber-300 px-4 py-2 text-base font-semibold text-slate-950 hover:bg-amber-200">
          Show
        </button>
      </div>
    </Form>
  );
}
