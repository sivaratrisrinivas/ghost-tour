import type { BuildingCandidate } from "@/lib/data/geosearch";

/** Link to the tour screen for a building. Safe to import from client components. */
export function tourHref(b: Pick<BuildingCandidate, "bbl" | "bin" | "label">): string {
  const p = new URLSearchParams({ bbl: b.bbl, bin: b.bin, label: b.label });
  return `/tour?${p.toString()}`;
}
