import { DATASETS, type EvidenceRecord } from "@/lib/tour/types";

/** How many records show before the "show all" control. */
export const EVIDENCE_PREVIEW = 10;

function Item({ r }: { r: EvidenceRecord }) {
  return (
    <li className="border-t border-slate-700 py-3 first:border-t-0">
      <p className="text-sm text-slate-400">
        {DATASETS[r.dataset].short} · #{r.id} · {r.date}
        {r.status ? ` · ${r.status}` : ""}
      </p>
      <p className="mt-1 break-words text-base text-slate-200">{r.summary || "(no description on the record)"}</p>
      <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-amber-300 underline">
        View city record
      </a>
    </li>
  );
}

/** R5.3. Uses <details> so it works without JavaScript. */
export default function EvidenceList({ evidence }: { evidence: EvidenceRecord[] }) {
  const head = evidence.slice(0, EVIDENCE_PREVIEW);
  const rest = evidence.slice(EVIDENCE_PREVIEW);
  return (
    <details className="mt-4">
      <summary className="cursor-pointer py-2 text-base font-medium text-amber-300">
        🔗 See records ({evidence.length})
      </summary>
      <ul className="mt-2">
        {head.map((r) => (
          <Item key={`${r.dataset}:${r.id}`} r={r} />
        ))}
      </ul>
      {rest.length > 0 && (
        <details>
          <summary className="cursor-pointer py-2 text-base text-amber-300">Show all {evidence.length}</summary>
          <ul>
            {rest.map((r) => (
              <Item key={`${r.dataset}:${r.id}`} r={r} />
            ))}
          </ul>
        </details>
      )}
    </details>
  );
}
