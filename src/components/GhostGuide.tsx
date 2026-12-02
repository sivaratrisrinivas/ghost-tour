"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * Task 33: the scratchboard ghost guide on the home page. Decorative only: the canvas is
 * aria-hidden and never takes a tap (pointer-events: none on the whole box).
 *
 * - First paint and no-JS: a still of frame 0 (`/ghost-guide.png`), rendered from the same piece.
 * - After first paint, in idle time, the engine is fetched (its own chunk) and mounted over the still.
 * - prefers-reduced-motion: the engine is never loaded; the still stays.
 *
 * States reach it through `setGhostState` (AddressSearch) and through clicks on any element with
 * `data-ghost-leave` (the demo link). Address-field focus, typing and the pointer come from the
 * engine's own `data-anidoodle="search"` binding.
 */
export type GhostState = "idle" | "busy" | "error" | "leaving";
const EVENT = "ghost-guide:state";

export function setGhostState(state: GhostState) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent<GhostState>(EVENT, { detail: state }));
}

export default function GhostGuide({ className = "" }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let destroyed = false;
    let ctrl: { setState(s: string): void; destroy(): void } | null = null;
    let last: GhostState = "idle";
    const onState = (e: Event) => {
      last = (e as CustomEvent<GhostState>).detail;
      ctrl?.setState(last);
    };
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.("[data-ghost-leave]")) setGhostState("leaving");
    };
    window.addEventListener(EVENT, onState);
    document.addEventListener("click", onClick, { capture: true });

    const start = () => {
      void Promise.all([import("@/lib/art/host"), import("@/lib/art/ghostGuide")]).then(([host, art]) => {
        if (destroyed) return;
        const c = host.mount(el, art.ghostGuide, { pauseControl: false, state: last });
        c.canvas.style.position = "relative"; // above the still, which is absolutely positioned
        ctrl = c;
        void c.ready.then(() => !destroyed && setLive(true));
      });
    };
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200));
    const handle = idle(start);

    return () => {
      destroyed = true;
      (window.cancelIdleCallback ?? window.clearTimeout)(handle);
      window.removeEventListener(EVENT, onState);
      document.removeEventListener("click", onClick, { capture: true });
      ctrl?.destroy();
    };
  }, []);

  return (
    <div ref={box} aria-hidden="true" className={`pointer-events-none relative aspect-square select-none ${className}`}>
      <Image
        src="/ghost-guide.png"
        alt=""
        width={560}
        height={560}
        priority
        sizes="(min-width: 1024px) 440px, 200px"
        className={`absolute inset-0 h-full w-full transition-opacity duration-400 ${live ? "opacity-0" : "opacity-100"}`}
      />
    </div>
  );
}
