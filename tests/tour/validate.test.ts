import { describe, expect, it } from "vitest";
import { computeFacts, formatMonthYear, heatSeasonStart, inHeatSeason, recentWinterStarts, renderFactsLine, sortEvidence, winterLabel } from "@/lib/tour/facts";
import { validateStop } from "@/lib/tour/validate";
import { recordUrl, type EvidenceRecord, type Stop } from "@/lib/tour/types";

const rec = (id: string, date: string, open = false): EvidenceRecord => ({
  dataset: "wvxf-dwi5",
  id,
  date,
  status: open ? "Open" : "Close",
  open,
  summary: "MOLD CONDITION",
  sourceUrl: recordUrl("wvxf-dwi5", id),
});

const ev = [rec("19429109", "2026-01-14", true), rec("15000001", "2022-03-02"), rec("16000002", "2024-07-09", true)];

function stop(over: Partial<Stop> = {}): Stop {
  const evidence = over.evidence ?? sortEvidence(ev);
  const facts = over.facts ?? computeFacts(evidence);
  return {
    ruleId: "leaks-mold",
    area: "Bathroom & ceilings",
    icon: "drop",
    severity: "high",
    factsLine: renderFactsLine(facts),
    look: "Look up at the bathroom ceiling for stains.",
    ask: `The city has ${facts.count} leak or mold records here, the latest in ${formatMonthYear(facts.lastDate)}. What was fixed?`,
    facts,
    evidence,
    textSource: "template",
    ...over,
  };
}

describe("facts", () => {
  it("computes count, open count, window and heat season", () => {
    expect(computeFacts(ev, "2026-02-01")).toEqual({
      count: 3,
      openCount: 2,
      firstDate: "2022-03-02",
      lastDate: "2026-01-14",
      heatSeasonCount: 2, // Jan and Mar, not Jul
      asOf: "2026-02-01",
      oldestOpenDate: "2024-07-09",
      winterStarts: [2025], // Mar 2022 is outside the 3 recent winters
    });
  });

  it("formats month-year and facts line", () => {
    expect(formatMonthYear("2026-01-14")).toBe("Jan 2026");
    expect(renderFactsLine(computeFacts(ev))).toBe("3 records, Mar 2022 – Jan 2026 (2 still open). Oldest still open: since Jul 2024.");
    expect(renderFactsLine(computeFacts([ev[1]]))).toBe("1 record, Mar 2022");
  });

  it("heat season is Oct–May", () => {
    expect(["2025-10-01", "2025-12-31", "2026-05-31"].every(inHeatSeason)).toBe(true);
    expect(["2026-06-01", "2026-09-30"].some(inHeatSeason)).toBe(false);
  });

  it("sorts newest first", () => {
    expect(sortEvidence(ev).map((r) => r.id)).toEqual(["19429109", "16000002", "15000001"]);
  });
});

describe("validateStop: no claim without a record", () => {
  it("accepts a well-formed stop", () => {
    expect(validateStop(stop())).toEqual({ ok: true });
  });

  it("R4.1 rejects a stop with no evidence", () => {
    const s = stop();
    expect(validateStop({ ...s, evidence: [] }).ok).toBe(false);
  });

  it("R4.2 rejects records without ID or city link, or links to another record", () => {
    expect(validateStop(stop({ evidence: [{ ...ev[0], id: "" }] })).ok).toBe(false);
    expect(validateStop(stop({ evidence: [{ ...ev[0], sourceUrl: "https://example.com/x?violationid=19429109" }] })).ok).toBe(false);
    expect(validateStop(stop({ evidence: [{ ...ev[0], sourceUrl: recordUrl("wvxf-dwi5", "999") }] })).ok).toBe(false);
    expect(validateStop(stop({ evidence: [{ ...ev[0], date: "Jan 2026" }] })).ok).toBe(false);
  });

  it("R4.5 rejects facts that don't match evidence", () => {
    const s = stop();
    expect(validateStop({ ...s, facts: { ...s.facts, count: 4 } })).toEqual({ ok: false, reason: "facts do not match evidence" });
  });

  it("R4.3 rejects numbers and dates that aren't in the evidence", () => {
    expect(validateStop(stop({ ask: "There were 14 leaks." })).ok).toBe(false);
    expect(validateStop(stop({ ask: "The latest was in Feb 2026." })).ok).toBe(false);
    expect(validateStop(stop({ look: "Mold since 2019." })).ok).toBe(false);
    expect(validateStop(stop({ look: "There were three leaks." })).ok).toBe(false);
    expect(validateStop(stop({ look: "Dozens of complaints." })).ok).toBe(false);
  });

  it("R4.3 allows evidence years, record IDs and open counts", () => {
    expect(validateStop(stop({ look: "Ask about violation 19429109 from 2024; 2 are open." })).ok).toBe(true);
  });
});

describe("ghost age (R10)", () => {
  it("picks the 3 recent heat seasons as of a day", () => {
    expect(recentWinterStarts("2026-02-01")).toEqual([2023, 2024, 2025]); // mid-season
    expect(recentWinterStarts("2026-08-01")).toEqual([2023, 2024, 2025]); // summer: the season that ended in May
    expect(recentWinterStarts("2026-10-01")).toEqual([2024, 2025, 2026]); // new season started
    expect(heatSeasonStart("2026-05-31")).toBe(2025);
    expect(heatSeasonStart("2026-06-01")).toBeNull();
    expect(winterLabel(2025)).toBe("2025–2026");
  });

  it("finds the oldest open record, or none", () => {
    expect(computeFacts(ev).oldestOpenDate).toBe("2024-07-09");
    expect(computeFacts([ev[1]]).oldestOpenDate).toBe("");
    expect(renderFactsLine(computeFacts([ev[1]]))).not.toContain("Oldest");
  });

  it("ignores records dated after the tour day", () => {
    expect(computeFacts([rec("1", "2026-01-14")], "2025-12-01").winterStarts).toEqual([]);
  });

  it("rejects tampered ghost-age facts or a stop computed for another day (R10.5)", () => {
    const s = stop();
    expect(validateStop({ ...s, facts: { ...s.facts, oldestOpenDate: "2022-03-02" } }).ok).toBe(false);
    expect(validateStop({ ...s, facts: { ...s.facts, winterStarts: [2023, 2024, 2025] } }).ok).toBe(false);
    expect(validateStop({ ...s, facts: { ...s.facts, asOf: "Jan 2026" } }).ok).toBe(false);
    expect(validateStop(s, s.facts.asOf)).toEqual({ ok: true });
    expect(validateStop(s, "1999-01-01").ok).toBe(false);
  });

  it("allows season years only for winters that have a record", () => {
    const s = stop({ facts: computeFacts(ev, "2026-02-01") });
    expect(validateStop({ ...s, ask: "Spread over 1 recent winter (2025–2026)." })).toEqual({ ok: true });
    expect(validateStop({ ...s, ask: "Spread over 1 recent winter (2023–2024)." }).ok).toBe(false);
  });
});
