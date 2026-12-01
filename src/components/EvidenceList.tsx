import Disclosure from "@/components/Disclosure";
import Icon from "@/components/Icon";
import TextLink from "@/components/TextLink";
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
      <TextLink href={r.sourceUrl} external tap className="mt-1">
        View city record
      </TextLink>
    </li>
  );
}

/**
 * R5.3. A <details> disclosure, so it works without JavaScript. Only the newest records render here;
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
    <Disclosure
      variant="plain"
      className="mt-4"
      summaryClassName="text-amber-300"
      summary={
        <>
          <Icon name="link" className="h-4 w-4" />
          <span>See the records ({p.total})</span>
        </>
      }
    >
      <ul>
        {p.shown.map((r) => (
          <EvidenceItem key={`${r.dataset}:${r.id}`} r={r} />
        ))}
      </ul>
      {p.more && (
        <TextLink href={recordsHref(building, ruleId)} tap className="mt-2 font-medium">
          Show all {p.total} records
        </TextLink>
      )}
    </Disclosure>
  );
}
