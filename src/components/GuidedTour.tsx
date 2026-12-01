"use client";

import { createContext, useContext, useState, useSyncExternalStore } from "react";
import { clearedKey, nextStop, stopDomId, parseCleared, stopNumber, toggleCleared } from "@/lib/tour/progress";

/**
 * R12 guided tour (design.md §14). The server render is the plain list: until hydration
 * `ready` is false, every stop is expanded and no controls render (R12.5).
 */

type Guide = {
  ready: boolean;
  order: string[];
  cleared: string[];
  current: string | null;
  setDone: (id: string, done: boolean) => void;
  open: (id: string) => void;
  goNext: () => void;
};

const GuideContext = createContext<Guide | null>(null);

// ---- sessionStorage as an external store (per tab, R12.4) ----
const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
function readStorage(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null; // storage blocked: the tour still works, it just won't remember
  }
}
function writeStorage(key: string, value: string[]) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore, see readStorage
  }
  listeners.forEach((l) => l());
}
const noop = () => () => {};

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Brings a stop's title row to the top of the screen and moves focus there for screen readers. */
function showStop(id: string) {
  const el = document.getElementById(stopDomId(id));
  if (!el) return;
  el.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  el.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
}

export default function GuidedTour({ bin, order, children }: { bin: string; order: string[]; children: React.ReactNode }) {
  const key = clearedKey(bin);
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const raw = useSyncExternalStore(subscribe, () => readStorage(key), () => null);
  const cleared = parseCleared(raw, order);
  const [picked, setPicked] = useState<string | null>(null);
  // The current stop is the one "Next stop" went to, else the first one not yet cleared.
  // The open stop (R16.3): the one the user picked, else the first not yet cleared; none once all are cleared.
  // A picked stop that is no longer on the tour (the flat stop after the apt changed) is dropped.
  const current = (picked !== null && order.includes(picked) ? picked : null) ?? nextStop(order, cleared, null);

  const guide: Guide = {
    ready,
    order,
    cleared,
    current,
    setDone(id, done) {
      const next = toggleCleared(order, cleared, id, done);
      writeStorage(key, next);
      if (done) {
        // Done opens the next stop. Keep the just-cleared row (and its tick) at the top of the screen,
        // with the next stop opening right under it.
        setPicked(nextStop(order, next, id));
        requestAnimationFrame(() => {
          document.getElementById(stopDomId(id))?.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
        });
      }
    },
    open(id) {
      setPicked(id);
      requestAnimationFrame(() => showStop(id));
    },
    goNext() {
      const target = nextStop(order, cleared, current);
      if (target === null) {
        document.getElementById("comebacks-heading")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
        return;
      }
      setPicked(target);
      requestAnimationFrame(() => showStop(target));
    },
  };

  return <GuideContext.Provider value={guide}>{children}</GuideContext.Provider>;
}

function useGuide(): Guide {
  const g = useContext(GuideContext);
  if (!g) throw new Error("useGuide outside GuidedTour");
  return g;
}

/**
 * Wraps one server-rendered stop (R12.3, R16.3). With JavaScript only the current stop is open; the
 * others keep their title row, which opens them on tap. Without JavaScript every stop is open.
 */
export function GuidedStop({ id, area, head, body }: { id: string; area: string; head: React.ReactNode; body: React.ReactNode }) {
  const g = useGuide();
  const done = g.ready && g.cleared.includes(id);
  const isOpen = !g.ready || g.current === id;
  return (
    <div data-current={(g.ready && isOpen) || undefined} data-cleared={done || undefined}>
      <div className="relative">
        {head}
        {!isOpen && (
          <button
            type="button"
            onClick={() => g.open(id)}
            aria-expanded="false"
            aria-label={`Open ${area}${done ? ", cleared" : ""}`}
            className="absolute -inset-2 rounded-card"
          />
        )}
      </div>
      {done && (
        <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-amber-200">
          {/* R14.1 checkmark morph: the ring fills and the tick draws in where the eye is, on the collapsing row. */}
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" className="check-ring check-ring-done" />
            <path className="check-draw" d="M8 12.5l2.7 2.7L16.2 9.6" pathLength={1} />
          </svg>
          Cleared
        </p>
      )}
      <div hidden={!isOpen}>
        {body}
        {g.ready && (
          <button
            type="button"
            onClick={() => g.setDone(id, !done)}
            data-print="hide"
            className={`press mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-4 text-base font-semibold ${
              done ? "border border-slate-600 text-slate-200" : "bg-slate-800 text-amber-200 ring-1 ring-amber-300/40"
            }`}
          >
            {done ? "Mark not done" : "Done looking"}
          </button>
        )}
      </div>
    </div>
  );
}

/** Sticky bottom bar (R12.1): within thumb reach, clear of the home indicator, gone once the list ends. */
export function ProgressBar() {
  const g = useGuide();
  if (!g.ready || g.order.length === 0) return null;
  const total = g.order.length;
  const allDone = g.cleared.length === total;
  return (
    <div
      data-print="hide"
      className="sticky bottom-0 z-10 -mx-4 mt-4 border-t border-slate-700 bg-[#0b1020]/95 px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] backdrop-blur"
    >
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-sm text-slate-300" aria-live="polite">
          <span className="block font-semibold text-slate-50">
            {allDone || g.current === null ? `All ${total} stops cleared` : `Stop ${stopNumber(g.order, g.current)} of ${total}`}
          </span>
          <span className="block">
            {g.cleared.length}/{total} cleared
          </span>
        </p>
        <button
          type="button"
          onClick={g.goNext}
          className="press min-h-11 shrink-0 rounded-lg bg-amber-300 px-4 text-base font-semibold text-slate-950"
        >
          {allDone ? "What to say ↓" : "Next stop ↓"}
        </button>
      </div>
    </div>
  );
}
