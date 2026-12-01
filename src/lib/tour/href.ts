import type { BuildingCandidate } from "@/lib/data/geosearch";

/** Link to the tour screen for a building. Safe to import from client components. */
export function tourHref(b: Pick<BuildingCandidate, "bbl" | "bin" | "label">): string {
  const p = new URLSearchParams({ bbl: b.bbl, bin: b.bin, label: b.label });
  return `/tour?${p.toString()}`;
}

/** Link to the full evidence list for one stop (tour screen shows only the newest few). */
export function recordsHref(b: Pick<BuildingCandidate, "bbl" | "bin" | "label">, stop: string, page = 1): string {
  const p = new URLSearchParams({ bbl: b.bbl, bin: b.bin, label: b.label, stop });
  if (page > 1) p.set("page", String(page));
  return `/tour/records?${p.toString()}`;
}
