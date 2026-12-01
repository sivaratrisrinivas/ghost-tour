"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import DemoLinks, { type DemoBuilding } from "@/components/DemoLinks";
import type { BuildingCandidate } from "@/lib/data/geosearch";
import { tourHref } from "@/lib/tour/href";

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "results"; candidates: BuildingCandidate[] }
  | { kind: "error"; message: string; lookupDown?: boolean };

export default function AddressSearch({ demos = [] }: { demos?: DemoBuilding[] }) {
  const [q, setQ] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inflight = useRef<AbortController | null>(null);

  // Nothing left running after the user leaves the page.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      inflight.current?.abort();
    },
    [],
  );

  /** One lookup at a time: a newer keystroke or submit aborts the older request, so its answer never lands (R14.6). */
  async function lookup(text: string, submitted: boolean) {
    inflight.current?.abort();
    const ctrl = new AbortController();
    inflight.current = ctrl;
    if (submitted) setState({ kind: "loading" });
    try {
      const res = await fetch(`/api/resolve?q=${encodeURIComponent(text)}`, { signal: ctrl.signal });
      const body = (await res.json()) as { candidates?: BuildingCandidate[]; error?: string };
      if (ctrl.signal.aborted) return;
      if (body.error === "geosearch_unavailable") {
        setState({
          kind: "error",
          message: "The city's address lookup isn't answering right now. Try again, or use a demo address below.",
          lookupDown: true,
        });
        return;
      }
      setState({ kind: "results", candidates: body.candidates ?? [] });
    } catch {
      if (ctrl.signal.aborted) return;
      setState({ kind: "error", message: "Couldn't reach the server. Check your connection and try again." });
    }
  }

  function onChange(text: string) {
    setQ(text);
    if (timer.current) clearTimeout(timer.current);
    if (text.trim().length < 3) {
      inflight.current?.abort();
      setState({ kind: "idle" });
      return;
    }
    // Suggest once typing pauses, not on every key.
    timer.current = setTimeout(() => void lookup(text, false), 300);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (timer.current) clearTimeout(timer.current);
    if (q.trim().length < 3) {
      setState({ kind: "error", message: "Type at least a street number and name." });
      return;
    }
    void lookup(q, true);
  }

  return (
    <section aria-label="Find the building">
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <label htmlFor="address" className="text-lg font-semibold">
          Which building are you viewing?
        </label>
        <input
          id="address"
          name="address"
          type="search"
          autoComplete="street-address"
          enterKeyHint="search"
          placeholder="e.g. 1530 Grand Concourse, Bronx"
          value={q}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-slate-600 bg-slate-900 px-4 py-3 text-lg text-slate-50 placeholder:text-slate-400 focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-300/40"
        />
        <button
          type="submit"
          disabled={state.kind === "loading"}
          className="press min-h-11 rounded-card bg-amber-300 px-4 py-3 text-lg font-semibold text-slate-950 hover:bg-amber-200 disabled:opacity-60"
        >
          {state.kind === "loading" ? "Searching…" : "Find building"}
        </button>
      </form>

      <div aria-live="polite" className="mt-6">
        {state.kind === "error" && <p className="text-base text-rose-200">{state.message}</p>}

        {state.kind === "results" && state.candidates.length === 0 && (
          <p className="text-base text-slate-300">
            No NYC building matched that. Try adding the borough or ZIP code, for example
            “1530 Grand Concourse, Bronx”.
          </p>
        )}

        {state.kind === "results" && state.candidates.length > 0 && (
          <>
            <h2 className="mb-3 text-base font-semibold text-slate-300">Pick the right building</h2>
            <ul className="flex flex-col gap-3">
              {state.candidates.map((c) => (
                <li key={c.bin}>
                  <Link
                    href={tourHref(c)}
                    className="block rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 hover:border-amber-300 focus:border-amber-300 focus:outline-none"
                  >
                    <span className="block text-lg font-semibold text-slate-50">{c.label}</span>
                    <span className="block text-sm text-slate-400">
                      BBL {c.bbl} · BIN {c.bin}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {/* R16.2: the demo list is a way out when the lookup is down, not something to read every time. */}
      {state.kind === "error" && state.lookupDown && <DemoLinks demos={demos} />}
    </section>
  );
}
