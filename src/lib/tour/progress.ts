/**
 * Guided-tour progress (design.md §14, R12). Pure: the client component keeps the state,
 * these functions decide what it means. Safe to import from client components.
 */

/** sessionStorage key for one building's cleared stops (per tab, R12.4). */
export function clearedKey(bin: string): string {
  return `ghost-tour:cleared:${bin}`;
}

/**
 * Reads stored cleared IDs. Keeps only IDs that are stops on this tour, once each, in tour order.
 * Anything else (bad JSON, wrong shape, stale stops from another tour) is ignored. Never throws.
 */
export function parseCleared(raw: string | null, order: readonly string[]): string[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const stored = new Set(data.filter((x): x is string => typeof x === "string"));
  return order.filter((id) => stored.has(id));
}

/** Adds or removes one stop, returning a new list in tour order. Unknown IDs are ignored. */
export function toggleCleared(order: readonly string[], cleared: readonly string[], id: string, done: boolean): string[] {
  const set = new Set(cleared);
  if (done) set.add(id);
  else set.delete(id);
  return order.filter((s) => set.has(s));
}

/**
 * The next stop to visit: the first one not cleared after `current`, wrapping round to the start.
 * `current` itself only counts last. Returns null when every stop is cleared.
 */
export function nextStop(order: readonly string[], cleared: readonly string[], current: string | null): string | null {
  const done = new Set(cleared);
  const start = current === null ? -1 : order.indexOf(current);
  for (let step = 1; step <= order.length; step++) {
    const id = order[(start + step + order.length) % order.length];
    if (!done.has(id)) return id;
  }
  return null;
}

/** "Stop N of M" position for the current stop (1-based), or 0 when it isn't on the tour. */
export function stopNumber(order: readonly string[], current: string | null): number {
  return current === null ? 0 : order.indexOf(current) + 1;
}

/** DOM id of a stop's card, the target of "Next stop". */
export function stopDomId(id: string): string {
  return `stop-${id}`;
}

/** The closing card's position in the deck (R17.3). */
export const END = "end";

/**
 * The card before `current` in tour order (R17.1 Back), ignoring cleared state.
 * From the closing card (`END` or null) it is the last stop; from the first stop there is none.
 */
export function prevStop(order: readonly string[], current: string | null): string | null {
  if (current === null || current === END) return order.at(-1) ?? null;
  const i = order.indexOf(current);
  return i > 0 ? order[i - 1] : null;
}
