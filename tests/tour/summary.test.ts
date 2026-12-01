import { describe, expect, it } from "vitest";
import type { DatasetStatus, RecordBundle } from "@/lib/data/source";
import { loadRecords, readFixtureIndex } from "@/lib/data/source";
import { assembleTour } from "@/lib/tour/build-tour";
import { DISCLAIMER, OLD_VIOLATIONS_NOTE, formatDay, hpdOnlineUrl, summarize } from "@/lib/tour/summary";
import { datasetPageUrl, type DatasetId } from "@/lib/tour/types";

const COUNTS: Record<DatasetId, number> = { "wvxf-dwi5": 12, "erm2-nwe9": 5, "eabe-havv": 3 };

function status(dataset: DatasetId, over: Partial<DatasetStatus> = {}): DatasetStatus {
  return {
    dataset,
    name: dataset,
    pageUrl: datasetPageUrl(dataset),
    ok: true,
    count: COUNTS[dataset],
    truncated: false,
    updatedAt: "2026-11-30T16:01:16.000Z",
    ...over,
  };
}

function bundle(over: Partial<RecordBundle> = {}): RecordBundle {
  return {
    records: [],
    datasets: [status("wvxf-dwi5"), status("erm2-nwe9"), status("eabe-havv")],
    origin: "live",
    hpdBuildingId: "47491",
    ...over,
  };
}

describe("formatDay", () => {
  it("formats timestamps in New York time and plain dates as given", () => {
    expect(formatDay("2026-11-30T16:01:16.000Z")).toBe("Nov 30, 2026");
    expect(formatDay("2026-12-01T03:00:00.000Z")).toBe("Nov 30, 2026"); // 10 PM in New York
    expect(formatDay("2026-11-30")).toBe("Nov 30, 2026");
  });
  it("returns null for missing or junk input", () => {
    expect(formatDay(null)).toBeNull();
    expect(formatDay("")).toBeNull();
    expect(formatDay("not a date")).toBeNull();
  });
});

describe("summarize (R5.4, R5.5)", () => {
  it("lists every dataset with its count and records-as-of date, and totals them", () => {
    const s = summarize(bundle(), COUNTS, []);
    expect(s.totalRecords).toBe(20);
    expect(s.datasets.map((d) => [d.name, d.count, d.asOf])).toEqual([
      ["HPD violations", 12, "Nov 30, 2026"],
      ["311 complaints", 5, "Nov 30, 2026"],
      ["DOB complaints", 3, "Nov 30, 2026"],
    ]);
    expect(s.notices).toEqual([]);
  });

  it("shows no as-of date when the city didn't give one", () => {
    const s = summarize(bundle({ datasets: [status("wvxf-dwi5", { updatedAt: null })] }), COUNTS, []);
    expect(s.datasets[0].asOf).toBeNull();
  });

  it("names a failed dataset and leaves it out of the total (R2.5)", () => {
    const s = summarize(
      bundle({ datasets: [status("wvxf-dwi5"), status("erm2-nwe9", { ok: false, error: "could not be loaded" })] }),
      COUNTS,
      [],
    );
    expect(s.totalRecords).toBe(12);
    expect(s.notices).toEqual(["311 complaints could not be loaded, so this tour leaves them out."]);
  });

  it("says when only the most recent records are shown (R2.6)", () => {
    const s = summarize(bundle({ datasets: [status("wvxf-dwi5", { truncated: true })] }), COUNTS, []);
    expect(s.notices).toEqual(["HPD violations: only the most recent 2000 records are shown."]);
  });

  it("labels saved records with their date (R2.9)", () => {
    const s = summarize(bundle({ origin: "fixture", savedAt: "2026-11-30T22:53:54.802Z" }), COUNTS, []);
    expect(s.notices[0]).toBe("Showing saved records from Nov 30, 2026, not live city data.");
  });

  it("links HPD Online only for a numeric building ID", () => {
    expect(hpdOnlineUrl("47491")).toBe("https://hpdonline.nyc.gov/hpdonline/building/47491");
    expect(hpdOnlineUrl(null)).toBeNull();
    expect(hpdOnlineUrl("47491/../x")).toBeNull();
  });

  it("states the old-violations note and the disclaimer without numbers (R5.6, R5.7)", () => {
    expect(OLD_VIOLATIONS_NOTE).toMatch(/still|stay open/);
    expect(DISCLAIMER).toMatch(/not legal advice/);
    expect(`${OLD_VIOLATIONS_NOTE} ${DISCLAIMER}`).not.toMatch(/\d/);
  });
});

describe("summary on the golden set", () => {
  it("per-stop counts match each stop's evidence, and dataset counts match the records", async () => {
    for (const e of await readFixtureIndex()) {
      const b = await loadRecords(e, { mode: "fixtures" });
      const t = assembleTour(e, b, new Date(e.savedAt), () => {});
      expect(t.summary.stops.map((s) => s.count)).toEqual(t.stops.map((s) => s.evidence.length));
      expect(t.summary.totalRecords).toBe(b.records.length);
      expect(t.summary.notices[0]).toMatch(/^Showing saved records from /);
      expect(t.summary.datasets.every((d) => d.asOf)).toBe(true);
    }
  });
});
