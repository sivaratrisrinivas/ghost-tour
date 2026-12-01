import Form from "next/form";

/**
 * R9.2, R12.6: optional unit input. next/form is a GET form: with JavaScript it navigates
 * client-side (no full reload), without it the browser submits it the usual way. Either way the
 * result is a plain ?apt= URL, and the flat stop is built and validated on the server.
 */
export default function FlatForm({ bbl, bin, label, apt }: { bbl: string; bin: string; label: string; apt: string | null }) {
  return (
    <Form
      action="/tour"
      scroll={false}
      data-print="hide"
      className="mt-3 flex items-center gap-2 rounded-full bg-surface py-1 pr-1 pl-5 ring-1 ring-white/[0.06] focus-within:ring-2 focus-within:ring-accent/70"
    >
      <input type="hidden" name="bbl" value={bbl} />
      <input type="hidden" name="bin" value={bin} />
      <input type="hidden" name="label" value={label} />
      <label htmlFor="apt" className="shrink-0 text-[15px] text-ink-3">
        Apt <span className="sr-only">you are viewing (optional)</span>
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
        className="min-w-0 flex-1 bg-transparent py-2 text-[17px] text-ink placeholder:text-ink-3 focus:outline-none"
      />
      <button type="submit" className="press min-h-11 rounded-full bg-surface-2 px-5 text-[15px] font-semibold text-ink hover:bg-hairline">
        Show
      </button>
    </Form>
  );
}
