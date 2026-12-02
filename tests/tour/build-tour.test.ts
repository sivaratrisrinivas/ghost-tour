import { describe, expect, it, vi } from "vitest";
import { assembleTour, buildTourForBuilding, type DroppedStop } from "@/lib/tour/build-tour";
import { loadRecords, readFixtureIndex, type RecordBundle } from "@/lib/data/source";
import { validateStop } from "@/lib/tour/validate";
import { recordUrl, type EvidenceRecord } from "@/lib/tour/types";

const NOW = new Date("2026-12-01T12:00:00Z");
const BUILDING = { bbl: "3026520051", bin: "3066352", label: "106 DIAMOND STREET, Brooklyn" };

function bundle(records: EvidenceRecord[]): RecordBundle {
  return { records, datasets: [], origin: "live", hpdBuildingId: null };
}

function leak(id: string, over: Partial<EvidenceRecord> = {}): EvidenceRecord {
  return {
    dataset: "wvxf-dwi5",
    id,
    date: "2025-01-15",
    status: "Open",
    open: true,
    summary: "ABATE THE VISIBLE MOLD CONDITION",
    sourceUrl: recordUrl("wvxf-dwi5", id),
    ...over,
  };
}

describe("assembleTour", () => {
  it("keeps validated stops and counts records by dataset and stop (R5.4 data)", () => {
    const heat: EvidenceRecord = { ...leak("2", { summary: "PROVIDE HOT WATER" }), dataset: "erm2-nwe9", sourceUrl: recordUrl("erm2-nwe9", "2") };
    const t = assembleTour(BUILDING, bundle([leak("1"), heat]), NOW);
    expect(t.stops.map((s) => s.ruleId)).toEqual(["leaks-mold"]);
    expect(t.countsByDataset).toEqual({ "wvxf-dwi5": 1, "erm2-nwe9": 1, "eabe-havv": 0 });
    expect(t.countsByRule).toEqual({ "leaks-mold": 1 });
    expect(t.generatedAt).toBe(NOW.toISOString());
  });

  it("drops a stop that fails validation and logs its rule ID and reason (R4.4)", async () => {
    // Simulate a template bug: the engine returns a stop with an invented number.
    vi.resetModules();
    vi.doMock("@/lib/rules/engine", async (orig) => {
      const real = await orig<typeof import("@/lib/rules/engine")>();
      // pass every argument through: the tour day (asOf) too, or the test depends on the real date
      return { runRules: (...args: Parameters<typeof real.runRules>) => real.runRules(...args).map((s) => ({ ...s, ask: `${s.ask} About 999 more.` })) };
    });
    const { assembleTour: assemble } = await import("@/lib/tour/build-tour");
    const log = vi.fn<(d: DroppedStop) => void>();
    const t = assemble(BUILDING, bundle([leak("1")]), NOW, log);
    expect(t.stops).toEqual([]);
    expect(log).toHaveBeenCalledWith({ ruleId: "leaks-mold", reason: 'number "999" is not in the evidence' });
    vi.doUnmock("@/lib/rules/engine");
  });

  it("returns no stops for no records", () => {
    expect(assembleTour(BUILDING, bundle([]), NOW).stops).toEqual([]);
  });
});

describe("buildTourForBuilding on the golden set (fixtures mode, no network)", () => {
  it("builds a validated tour for every golden building", async () => {
    const net = vi.spyOn(globalThis, "fetch");
    for (const e of await readFixtureIndex()) {
      const t = await buildTourForBuilding(e, (b) => loadRecords(b, { mode: "fixtures" }), NOW);
      expect(t.origin).toBe("fixture");
      for (const s of t.stops) expect(validateStop(s)).toEqual({ ok: true });
    }
    expect(net).not.toHaveBeenCalled();
  });
});
