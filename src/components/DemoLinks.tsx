import Link from "next/link";
import Icon from "@/components/Icon";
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
      <h2 className="eyebrow mb-2 px-5 text-ink-3">{heading}</h2>
      <ul className="overflow-hidden rounded-field bg-surface ring-1 ring-white/[0.06]">
        {demos.map((d) => (
          <li key={d.slug} className="border-t border-hairline first:border-t-0">
            <Link href={tourHref(d)} data-ghost-leave className="flex min-h-12 items-center gap-3 px-5 py-3 text-[17px] text-ink hover:bg-surface-2 active:bg-surface-2">
              <span className="min-w-0 flex-1 truncate">{d.label}</span>
              <Icon name="chevron-right" className="h-4 w-4 shrink-0 text-ink-3" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
