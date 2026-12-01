import type { BuildingCandidate } from "@/lib/data/geosearch";

/** Link to the tour screen for a building. Safe to import from client components. */
type Target = Pick<BuildingCandidate, "bbl" | "bin" | "label"> & { apt?: string | null };

export function tourHref(b: Target): string {
  const p = new URLSearchParams({ bbl: b.bbl, bin: b.bin, label: b.label });
  if (b.apt) p.set("apt", b.apt);
  return `/tour?${p.toString()}`;
}

/** Link to the full evidence list for one stop (tour screen shows only the newest few). */
export function recordsHref(b: Target, stop: string, page = 1): string {
  const p = new URLSearchParams({ bbl: b.bbl, bin: b.bin, label: b.label, stop });
  if (b.apt) p.set("apt", b.apt);
  if (page > 1) p.set("page", String(page));
  return `/tour/records?${p.toString()}`;
}
