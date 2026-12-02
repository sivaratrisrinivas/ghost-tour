"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import DemoLinks, { type DemoBuilding } from "@/components/DemoLinks";
import { setGhostState } from "@/components/GhostGuide";
import Icon from "@/components/Icon";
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

  // Task 33: the ghost guide follows the lookup. Typing or a pending lookup swings the lantern;
  // nothing found or a failed lookup is a shrug.
  const pending = state.kind === "loading";
  useEffect(() => {
    if (state.kind === "error" || (state.kind === "results" && state.candidates.length === 0)) setGhostState("error");
    else if (!pending) setGhostState("idle");
  }, [state, pending]);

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
    setGhostState("busy");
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
    setGhostState("busy");
    void lookup(q, true);
  }

  return (
    <section aria-label="Find the building">
      <form onSubmit={onSubmit} role="search">
        <label htmlFor="address" className="sr-only">
          Address of the building you are viewing
        </label>
        <div className="flex items-center gap-2 rounded-full bg-surface py-1.5 pr-1.5 pl-5 ring-1 ring-white/[0.08] focus-within:ring-2 focus-within:ring-accent/70">
          <input
            id="address"
            name="address"
            type="search"
            autoComplete="street-address"
            enterKeyHint="search"
            placeholder="1530 Grand Concourse, Bronx"
            value={q}
            data-anidoodle="search"
            onChange={(e) => onChange(e.target.value)}
            className="min-w-0 flex-1 bg-transparent py-2 text-[17px] text-ink placeholder:text-ink-3 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          <button
            type="submit"
            disabled={state.kind === "loading"}
            aria-label={state.kind === "loading" ? "Searching" : "Find building"}
            className="press flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-black hover:bg-accent-hover disabled:opacity-60"
          >
            {state.kind === "loading" ? (
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-black" />
            ) : (
              <Icon name="arrow-right" className="h-5 w-5" />
            )}
          </button>
        </div>
      </form>

      <div aria-live="polite" className="mt-4">
        {state.kind === "error" && <p className="px-5 text-[15px] text-sev-high">{state.message}</p>}

        {state.kind === "results" && state.candidates.length === 0 && (
          <p className="px-5 text-[15px] text-ink-2">
            No NYC building matched that. Try adding the borough or ZIP code, for example “1530 Grand Concourse, Bronx”.
          </p>
        )}

        {state.kind === "results" && state.candidates.length > 0 && (
          <>
            <h2 className="sr-only">Pick the right building</h2>
            <ul className="overflow-hidden rounded-field bg-surface ring-1 ring-white/[0.06]">
              {state.candidates.map((c) => (
                <li key={c.bin} className="border-t border-hairline first:border-t-0">
                  <Link href={tourHref(c)} data-ghost-leave className="flex min-h-14 items-center gap-3 px-5 py-3 hover:bg-surface-2 focus-visible:bg-surface-2 active:bg-surface-2">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[17px] text-ink">{c.label}</span>
                      <span className="block text-[13px] text-ink-3">
                        BBL {c.bbl} · BIN {c.bin}
                      </span>
                    </span>
                    <Icon name="chevron-right" className="h-4 w-4 shrink-0 text-ink-3" />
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
