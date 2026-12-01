/** Shared fast-check arbitraries: realistic evidence records built from real fixture text. */
import fc from "fast-check";
import { recordUrl, type DatasetId, type EvidenceRecord } from "@/lib/tour/types";

const SUMMARIES = [
  "§ 27-2005 ADM CODE REPAIR THE BROKEN OR DEFECTIVE PLASTERED SURFACES AND PAINT IN A UNIFORM COLOR AT CEILING IN THE BATHROOM",
  "§ 27-2017.3 HMC: TRACE AND REPAIR THE SOURCE AND ABATE THE VISIBLE MOLD CONDITION",
  "§ 27-2056.6 ADM CODE - CORRECT THE LEAD-BASED PAINT HAZARD",
  "§ 27-2018 ADM CODE ABATE THE NUISANCE CONSISTING OF ROACHES",
  "§ 27-2031 ADM CODE PROVIDE ADEQUATE SUPPLY OF HEAT",
  "§ 27-2045 ADM CODE REPAIR OR REPLACE THE SMOKE DETECTOR",
  "HEAT/HOT WATER — ENTIRE BUILDING",
  "WATER LEAK — SLOW LEAK",
  "UNSANITARY CONDITION — PESTS",
  "ELECTRIC — WIRING",
  "GENERAL — COOKING GAS",
  "Rodent — Rat Sighting",
  "Plumbing: Defective/Leaking/Not Maintained",
  "Boiler: Defective/Inoperative/No Permit",
  "Electrical Wiring: Defective/Exposed In Progress",
  "",
];

export const isoDate = fc
  .date({ min: new Date("2015-01-01T00:00:00Z"), max: new Date("2026-12-31T00:00:00Z"), noInvalidDate: true })
  .map((d) => d.toISOString().slice(0, 10));

const dataset = fc.constantFrom<DatasetId>("wvxf-dwi5", "erm2-nwe9", "eabe-havv");

/** A well-formed evidence record as the normalizers produce it. */
export const evidenceRecord: fc.Arbitrary<EvidenceRecord> = fc
  .record({
    dataset,
    id: fc.integer({ min: 1, max: 99_999_999 }).map(String),
    date: isoDate,
    open: fc.boolean(),
    summary: fc.constantFrom(...SUMMARIES),
    hpdClass: fc.constantFrom("A", "B", "C", "I", undefined),
    dobCategory: fc.constantFrom("94", "58", "59", "65", "6S", "05", undefined),
  })
  .map(({ dataset, id, date, open, summary, hpdClass, dobCategory }) => {
    const [complaintType, descriptor] = summary.includes(" — ") ? summary.split(" — ") : [undefined, undefined];
    return {
      dataset,
      id,
      date,
      open,
      status: open ? "Open" : "Closed",
      summary,
      sourceUrl: recordUrl(dataset, id),
      ...(dataset === "wvxf-dwi5" && hpdClass ? { hpdClass } : {}),
      ...(dataset === "erm2-nwe9" && complaintType ? { complaintType, descriptor } : {}),
      ...(dataset === "eabe-havv" && dobCategory ? { dobCategory } : {}),
    } as EvidenceRecord;
  });

/** Distinct IDs per dataset, as in real data. */
export const evidenceList = (min = 0, max = 40) =>
  fc.uniqueArray(evidenceRecord, { minLength: min, maxLength: max, selector: (r) => `${r.dataset}:${r.id}` });

/** Anything at all, shaped loosely like a record: for "never throws" properties. */
export const junkRecord = fc.oneof(
  evidenceRecord,
  fc.anything(),
  fc.record(
    {
      dataset: fc.oneof(dataset, fc.string()),
      id: fc.oneof(fc.string(), fc.constant(undefined), fc.integer()),
      date: fc.oneof(isoDate, fc.string(), fc.constant(null)),
      summary: fc.oneof(fc.string(), fc.constant(undefined), fc.integer()),
      complaintType: fc.oneof(fc.string(), fc.constant(null)),
      descriptor: fc.oneof(fc.string(), fc.constant(undefined)),
      hpdClass: fc.oneof(fc.string(), fc.constant(undefined)),
      open: fc.oneof(fc.boolean(), fc.string()),
      status: fc.oneof(fc.string(), fc.constant(undefined)),
      sourceUrl: fc.oneof(fc.string(), fc.constant(undefined)),
    },
    { requiredKeys: [] },
  ),
) as fc.Arbitrary<EvidenceRecord>;
