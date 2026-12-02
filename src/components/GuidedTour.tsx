"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, useContext, useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";
import Icon from "@/components/Icon";
import { END, clearedKey, nextStop, parseCleared, prevStop, stopDomId, stopNumber, toggleCleared } from "@/lib/tour/progress";

/**
 * R17 card deck (design.md §19), built on the R12 guided tour. The server render is the plain list:
 * until hydration `ready` is false, every card shows and no controls render (R17.4).
 * `current` is a stop ID, or END for the closing card.
 */

/** "key" moves (← →) never animate: they repeat fast and must feel instant (R18.4). */
type Dir = "load" | "next" | "back" | "key";
type StopMeta = { id: string; area: string; icon: string };

type Guide = {
  ready: boolean;
  stops: StopMeta[];
  order: string[];
  cleared: string[];
  current: string;
  dir: Dir;
  /** Bumps on every step, so the incoming card remounts and its entrance restarts cleanly (R17.5). */
  step: number;
  go: (id: string) => void;
  done: () => void;
  undo: (id: string) => void;
  back: (d?: Dir) => void;
  next: (d?: Dir) => void;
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

/** After a step, bring the top of the deck into view (no smooth scroll: the card's entrance is the one motion) and focus its title for screen readers. */
function showCard(id: string) {
  requestAnimationFrame(() => {
    const deck = document.getElementById("deck");
    if (deck && deck.getBoundingClientRect().top < 0) deck.scrollIntoView({ block: "start" });
    const target = document.getElementById(id === END ? "tour-end" : stopDomId(id));
    target?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  });
}

export default function GuidedTour({ bin, stops, children }: { bin: string; stops: StopMeta[]; children: React.ReactNode }) {
  const order = stops.map((s) => s.id);
  const key = clearedKey(bin);
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const raw = useSyncExternalStore(subscribe, () => readStorage(key), () => null);
  const cleared = parseCleared(raw, order);
  const [picked, setPicked] = useState<string | null>(null);
  const [dir, setDir] = useState<Dir>("load");
  const [step, setStep] = useState(0);
  // The picked card if it is still on the tour (the flat stop goes when the apt changes), else the
  // first stop not yet cleared, else the closing card. So a reload resumes where the user was.
  const current = picked === END || (picked !== null && order.includes(picked)) ? picked : (nextStop(order, cleared, null) ?? END);

  const position = (id: string) => (id === END ? order.length : order.indexOf(id));
  function move(to: string, d?: Dir) {
    setDir(d ?? (position(to) < position(current) ? "back" : "next"));
    setPicked(to);
    setStep((n) => n + 1);
    showCard(to);
  }

  const guide: Guide = {
    ready,
    stops,
    order,
    cleared,
    current,
    dir,
    step,
    go: (id) => id !== current && move(id),
    done() {
      if (current === END) return;
      const after = toggleCleared(order, cleared, current, true);
      writeStorage(key, after);
      move(nextStop(order, after, current) ?? END, "next");
    },
    undo: (id) => writeStorage(key, toggleCleared(order, cleared, id, false)),
    back(d = "back") {
      const p = prevStop(order, current);
      if (p) move(p, d);
    },
    next(d = "next") {
      if (current === END) return;
      const i = order.indexOf(current);
      move(i < order.length - 1 ? order[i + 1] : END, d);
    },
  };

  // R18.4: ← and → step through the cards (moves only; nothing is marked cleared).
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key === "ArrowLeft") guide.back("key");
    else if (e.key === "ArrowRight") guide.next("key");
    else return;
    e.preventDefault();
  });
  useEffect(() => {
    const h = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  return <GuideContext.Provider value={guide}>{children}</GuideContext.Provider>;
}

function useGuide(): Guide {
  const g = useContext(GuideContext);
  if (!g) throw new Error("useGuide outside GuidedTour");
  return g;
}

/** The entrance wrapper for whichever card is current. Keyed on the step, so a fast second tap restarts it. */
function Entrance({ show, children }: { show: boolean; children: React.ReactNode }) {
  const g = useGuide();
  if (!g.ready) return <>{children}</>;
  return (
    <div key={show ? g.step : "idle"} className={show && (g.dir === "next" || g.dir === "back") ? "deck-in" : undefined} data-dir={g.dir}>
      {children}
    </div>
  );
}

/** One stop card in the deck (R17.1). With JavaScript only the current card shows; without it, all of them. */
export function GuidedStop({ id, severity, children }: { id: string; severity: string; children: React.ReactNode }) {
  const g = useGuide();
  const isCurrent = g.current === id;
  const done = g.ready && g.cleared.includes(id);
  return (
    <li id={stopDomId(id)} data-severity={severity} className="stop-card" hidden={g.ready && !isCurrent}>
      <Entrance show={isCurrent}>
        {done && (
          <p className="mb-3 flex items-center gap-2 px-1 text-[15px] text-ink-2" data-print="hide">
            <Tick className="h-5 w-5 text-accent" />
            Cleared
            <button type="button" onClick={() => g.undo(id)} className="press ml-auto min-h-11 px-2 font-medium text-accent">
              Mark not done
            </button>
          </p>
        )}
        {children}
      </Entrance>
    </li>
  );
}

function Tick({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9.5" fill="currentColor" fillOpacity="0.18" stroke="none" />
      <path className="check-draw" d="M8 12.5l2.7 2.7L16.2 9.6" pathLength={1} />
    </svg>
  );
}

/**
 * The closing card (R17.3). Without JavaScript only its server content (loose comebacks) shows,
 * at the end of the plain list.
 */
export function GuidedEnd({ children }: { children: React.ReactNode }) {
  const g = useGuide();
  const isCurrent = g.current === END;
  if (!g.ready) return <>{children}</>;
  const total = g.order.length;
  return (
    <section id="tour-end" hidden={!isCurrent} aria-labelledby="tour-end-title" data-print="hide" className="mt-4 lg:mt-0">
      <Entrance show={isCurrent}>
        <div className="lantern-light rounded-card bg-surface p-card ring-1 ring-white/[0.06]">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 id="tour-end-title" tabIndex={-1} className="title-lg focus:outline-none">
                {g.cleared.length === total ? "That's the tour." : "Almost there."}
              </h2>
              <p className="mt-2 text-[17px] text-ink-2">
                {g.cleared.length} of {total} stops cleared.
              </p>
            </div>
            {/* Task 33: the ghost guide cheers when every stop is cleared. A still of the same piece. */}
            {g.cleared.length === total && (
              <Image src="/ghost-cheer.png" alt="" aria-hidden="true" width={560} height={560} sizes="112px" className="-my-4 -mr-3 h-28 w-28 shrink-0" />
            )}
          </div>
          <ul className="mt-5 overflow-hidden rounded-field bg-surface-2/70">
            {g.stops.map((s) => {
              const done = g.cleared.includes(s.id);
              return (
                <li key={s.id} className="border-t border-hairline first:border-t-0">
                  <button type="button" onClick={() => g.go(s.id)} className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left text-[17px] hover:bg-surface-2 active:bg-surface-2">
                    {done ? <Tick className="h-6 w-6 shrink-0 text-accent" /> : <Icon name={s.icon} className="h-6 w-6 shrink-0 text-ink-3" />}
                    <span className={`min-w-0 flex-1 ${done ? "text-ink-2" : "text-ink"}`}>{s.area}</span>
                    <span className="sr-only">{done ? ", cleared" : ", not cleared"}</span>
                    <Icon name="chevron-right" className="h-4 w-4 shrink-0 text-ink-3" />
                  </button>
                </li>
              );
            })}
          </ul>
          {children}
        </div>
      </Entrance>
    </section>
  );
}

/**
 * The deck bar (R17.1, R12.1, R18.2). Below lg: a sticky bar in thumb reach, clear of the home
 * indicator, with progress segments. At lg: an inline row under the card (the sidebar navigator
 * replaces the segments). Static on a step: only the segment colours change.
 */
export function DeckBar() {
  const g = useGuide();
  if (!g.ready || g.order.length === 0) return null;
  const total = g.order.length;
  const atEnd = g.current === END;
  const isCleared = !atEnd && g.cleared.includes(g.current);
  const lastOpen = !atEnd && !isCleared && nextStop(g.order, toggleCleared(g.order, g.cleared, g.current, true), g.current) === null;
  const canBack = prevStop(g.order, g.current) !== null;

  const primary =
    "press flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-accent px-6 text-[17px] font-semibold text-black hover:bg-accent-hover lg:flex-none lg:px-8";
  return (
    <div data-print="hide" className="deck-bar material sticky bottom-0 z-10 -mx-5 mt-4 border-t border-white/[0.06] px-5 pt-0 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] md:bottom-4 md:mx-0 md:rounded-[1.75rem] md:border md:px-4 md:pb-3 md:shadow-2xl md:shadow-black/60">
      <div className="flex gap-1.5 lg:hidden" role="group" aria-label="Stops">
        {g.stops.map((s, i) => {
          const on = s.id === g.current;
          const done = g.cleared.includes(s.id);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => g.go(s.id)}
              aria-current={on ? "step" : undefined}
              aria-label={`Stop ${i + 1}: ${s.area}${done ? ", cleared" : ""}`}
              className="group flex h-11 flex-1 items-center"
            >
              <span
                className={`segment block h-1 w-full rounded-full ${on ? "bg-ink" : done ? "bg-ink-3" : "bg-hairline group-hover:bg-ink-3"}`}
              />
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => g.back()}
          disabled={!canBack}
          aria-label="Previous stop"
          className="press flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink hover:bg-hairline disabled:text-hairline disabled:hover:bg-surface-2"
        >
          <Icon name="chevron-left" className="h-5 w-5" />
        </button>
        <p className="sr-only" aria-live="polite">
          {atEnd ? "End of the tour" : `Stop ${stopNumber(g.order, g.current)} of ${total}`}, {g.cleared.length} of {total} cleared
        </p>
        <p aria-hidden="true" className="hidden flex-1 text-[13px] text-ink-3 lg:block">
          <kbd className="rounded bg-surface-2 px-1.5 py-0.5 font-sans">←</kbd> <kbd className="rounded bg-surface-2 px-1.5 py-0.5 font-sans">→</kbd> to move between stops
        </p>
        {atEnd ? (
          <Link href="/" className={primary}>
            Check another building
          </Link>
        ) : (
          <button type="button" onClick={isCleared ? () => g.next() : g.done} className={primary}>
            {isCleared ? "Next" : lastOpen ? "Done, finish" : "Done, next"}
            <Icon name="arrow-right" className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Desktop stop navigator (R18.1): every stop at a glance in the sidebar, the current one marked.
 * Hidden below lg (the segments do this job there) and before hydration (the plain list needs no navigator).
 */
export function DeckNav() {
  const g = useGuide();
  if (!g.ready || g.order.length === 0) return null;
  const total = g.order.length;
  return (
    <nav aria-label="Stops" data-print="hide" className="mt-8 hidden lg:block">
      <p className="eyebrow px-3 text-ink-3">
        {g.cleared.length} of {total} cleared
      </p>
      <ol className="mt-2 flex flex-col gap-0.5">
        {g.stops.map((s, i) => {
          const on = s.id === g.current;
          const done = g.cleared.includes(s.id);
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => g.go(s.id)}
                aria-current={on ? "step" : undefined}
                className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[15px] ${
                  on ? "bg-surface text-ink" : "text-ink-2 hover:bg-surface/60 hover:text-ink"
                }`}
              >
                <span className="w-4 shrink-0 text-right text-[13px] tabular-nums text-ink-3">{i + 1}</span>
                <span className="min-w-0 flex-1">{s.area}</span>
                {done && <Tick className="h-5 w-5 shrink-0 text-accent" />}
                <span className="sr-only">{done ? ", cleared" : ""}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
