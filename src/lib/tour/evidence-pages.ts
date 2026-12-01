/**
 * Splitting a stop's evidence for display (design.md §8: 10 newest on the tour, "show all" elsewhere).
 * Pure, so the UI never computes counts or ranges itself (steering structure.md).
 */
import type { EvidenceRecord } from "@/lib/tour/types";

/** Records shown on the tour screen before the "show all" link. */
export const EVIDENCE_PREVIEW = 10;
/** Records per page on the full records screen. */
export const EVIDENCE_PAGE_SIZE = 100;

export interface EvidencePreview {
  shown: EvidenceRecord[];
  total: number;
  /** True when the tour screen shows fewer than all records. */
  more: boolean;
}

export function evidencePreview(evidence: EvidenceRecord[], size = EVIDENCE_PREVIEW): EvidencePreview {
  return { shown: evidence.slice(0, size), total: evidence.length, more: evidence.length > size };
}

export interface EvidencePage {
  items: EvidenceRecord[];
  /** 1-based, clamped to [1, pages]. */
  page: number;
  pages: number;
  /** 1-based position of the first and last record on this page (0 and 0 when empty). */
  from: number;
  to: number;
  total: number;
  /** e.g. "Records 101–200 of 412" */
  rangeLine: string;
}

/** Parses a `page` query value; anything that isn't a positive integer becomes 1. */
export function parsePage(raw: string): number {
  return /^[1-9]\d{0,5}$/.test(raw) ? Number(raw) : 1;
}

export function evidencePage(evidence: EvidenceRecord[], requested: number, size = EVIDENCE_PAGE_SIZE): EvidencePage {
  const total = evidence.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(Math.max(1, Math.floor(requested) || 1), pages);
  const start = (page - 1) * size;
  const items = evidence.slice(start, start + size);
  const from = items.length ? start + 1 : 0;
  const to = start + items.length;
  const noun = total === 1 ? "record" : "records";
  const rangeLine = total <= size ? `${total} ${noun}` : `Records ${from}–${to} of ${total}`;
  return { items, page, pages, from, to, total, rangeLine };
}
