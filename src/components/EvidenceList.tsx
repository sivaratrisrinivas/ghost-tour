import Link from "next/link";
import Icon from "@/components/Icon";
import { evidencePreview } from "@/lib/tour/evidence-pages";
import { recordsHref } from "@/lib/tour/href";
import { DATASETS, type EvidenceRecord } from "@/lib/tour/types";

export function EvidenceItem({ r }: { r: EvidenceRecord }) {
  return (
    <li className="border-t border-slate-700/70 py-3 first:border-t-0">
      <p className="text-sm text-slate-400">
        {DATASETS[r.dataset].short} · #{r.id} · {r.date}
        {r.status ? ` · ${r.status}` : ""}
        {r.apartment ? ` · Apt ${r.apartment}` : ""}
        {r.story ? ` · Story ${r.story}` : ""}
      </p>
      <p className="mt-1 break-words text-base text-slate-200">{r.summary || "(no description on the record)"}</p>
      <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center text-amber-300 underline underline-offset-4">
        View city record
      </a>
    </li>
  );
}

/**
 * R5.3. Uses <details> so it works without JavaScript. Only the newest records render here;
 * the rest are one link away, which keeps a 400-record building's tour page small on a phone.
 */
export default function EvidenceList({
  evidence,
  ruleId,
  building,
}: {
  evidence: EvidenceRecord[];
  ruleId: string;
  building: { bbl: string; bin: string; label: string; apt: string | null };
}) {
  const p = evidencePreview(evidence);
  return (
    <details className="group mt-4 border-t border-slate-700/70 pt-2">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 py-2 text-base font-medium text-amber-300 [&::-webkit-details-marker]:hidden">
        <Icon name="link" className="h-4 w-4" />
        <span>See the records ({p.total})</span>
        <span aria-hidden="true" className="ml-auto transition-transform group-open:rotate-90 motion-reduce:transition-none">
          ›
        </span>
      </summary>
      <ul className="mt-1">
        {p.shown.map((r) => (
          <EvidenceItem key={`${r.dataset}:${r.id}`} r={r} />
        ))}
      </ul>
      {p.more && (
        <Link
          href={recordsHref(building, ruleId)}
          className="mt-2 inline-flex min-h-11 items-center text-base font-medium text-amber-300 underline underline-offset-4"
        >
          Show all {p.total} records
        </Link>
      )}
    </details>
  );
}
