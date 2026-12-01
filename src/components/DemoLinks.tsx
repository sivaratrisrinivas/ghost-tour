import Link from "next/link";
import { tourHref } from "@/lib/tour/href";

export interface DemoBuilding {
  slug: string;
  label: string;
  bbl: string;
  bin: string;
}

/** Golden-set addresses, so the app is demoable even when GeoSearch is down (R1.5). */
export default function DemoLinks({ demos, heading = "Or try a demo building" }: { demos: DemoBuilding[]; heading?: string }) {
  if (demos.length === 0) return null;
  return (
    <section aria-label="Demo buildings" className="mt-8">
      <h2 className="mb-3 text-base font-semibold text-slate-300">{heading}</h2>
      <ul className="flex flex-col gap-2">
        {demos.map((d) => (
          <li key={d.slug}>
            <Link href={tourHref(d)} className="block rounded-xl border border-slate-700 px-4 py-3 text-base text-amber-300 underline hover:border-amber-300">
              {d.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
