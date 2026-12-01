/** "This flat" filter helpers (design.md §11, R9). Pure, safe to import from client components. */

export const FLAT_AREA = "This flat";
export const FLAT_SCOPE = "HPD violations for this unit";
/** R9.5: never call a unit "clean"; the absence of unit records says nothing about the flat. */
export const FLAT_NO_MATCH = "No unit-level records. The building stops still apply.";

const APT = /^[A-Za-z0-9 /-]{1,12}$/;

/** R9.6: the apartment the user typed, trimmed, or null if it is empty or not a plausible unit. */
export function parseApt(raw: string): string | null {
  const t = raw.trim();
  return APT.test(t) ? t : null;
}

/** Case-insensitive, trimmed comparison (R9.3). */
export function sameApt(recordApt: unknown, apt: string): boolean {
  return typeof recordApt === "string" && recordApt.trim().toUpperCase() === apt.trim().toUpperCase();
}
