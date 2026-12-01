import { describe, expect, it } from "vitest";
import { RULES } from "@/lib/rules/rules";
import { runRules } from "@/lib/rules/engine";
import { validateStop } from "@/lib/tour/validate";
import { recordUrl, type EvidenceRecord, type RuleId } from "@/lib/tour/types";
import { goldenRecords, rec } from "./golden-records";

const rule = (id: RuleId) => RULES.find((r) => r.id === id)!;
const HPD = "wvxf-dwi5";
const S311 = "erm2-nwe9";
const DOB = "eabe-havv";

/** Positive and negative matcher examples, all real fixture rows (design.md §4.2). */
const EXAMPLES: Partial<Record<RuleId, { yes: [string, string, string][]; no: [string, string, string][] }>> = {
  "leaks-mold": {
    yes: [
      [HPD, "15112770", "visible mold at bathroom ceiling"],
      [HPD, "17794185", "defective plastered surfaces"],
      [HPD, "16614776", "evidence of a water leak"],
      [HPD, "15118541", "roof leaks at ceiling"],
      [HPD, "19259130", "leaky faucets at bathtub"],
      [S311, "61057660", "311 WATER LEAK — DAMP SPOT"],
      [S311, "64818995", "311 PAINT/PLASTER — CEILING"],
      [S311, "64395413", "311 UNSANITARY CONDITION — MOLD"],
    ],
    no: [
      [DOB, "2379160", "DOB 23 sidewalk shed"],
      [HPD, "16102814", "roach infestation"],
      [HPD, "19383649", "lead-based paint hazard"],
      [HPD, "17794183", "paint walls a light color"],
      [HPD, "19044457", "provide hot water (HOT WATER is not a leak)"],
      [S311, "69827113", "311 UNSANITARY CONDITION — PESTS"],
      [S311, "70641706", "311 PLUMBING — WATER SUPPLY"],
      [S311, "66486897", "311 Standing Water"],
      [S311, "69616124", "311 HEAT/HOT WATER"],
    ],
  },
  "heat-hot-water": {
    yes: [
      [HPD, "18510787", "provide an adequate supply of heat"],
      [HPD, "19044457", "provide hot water at all fixtures"],
      [S311, "69616124", "311 HEAT/HOT WATER — APARTMENT ONLY"],
      [DOB, "2389886", "DOB 58 Boiler: Defective/Inoperative/No Permit"],
    ],
    no: [
      [HPD, "15112771", "paint metal heat riser (a paint order)"],
      [HPD, "16614776", "water leak at ceiling"],
      [HPD, "16102814", "roach infestation"],
      [S311, "70641706", "311 PLUMBING — WATER SUPPLY"],
      [S311, "62132639", "311 GENERAL — COOKING GAS"],
      [DOB, "2451583", "DOB 59 electrical wiring (not a boiler)"],
    ],
  },
  pests: {
    yes: [
      [HPD, "16102814", "roach infestation"],
      [HPD, "18936517", "mice infestation"],
      [HPD, "19310106", "evidence of rats"],
      [HPD, "19259121", "pests (spiders)"],
      [S311, "69827113", "311 UNSANITARY CONDITION — PESTS"],
      [S311, "69921123", "311 Rodent — Mouse Sighting"],
      [S311, "65683902", "311 Rodent — Rat Sighting"],
    ],
    no: [
      [HPD, "18870077", "file annual bedbug report (paperwork)"],
      [HPD, "15112770", "visible mold"],
      [S311, "64395413", "311 UNSANITARY CONDITION — MOLD"],
      [S311, "69616124", "311 HEAT/HOT WATER"],
    ],
  },
  "class-c-open": {
    yes: [
      [HPD, "19310106", "open Class C rats"],
      [HPD, "19350711", "open Class C no gas at range"],
    ],
    no: [
      [HPD, "18936517", "closed Class C"],
      [HPD, "19259121", "open Class B"],
      [S311, "71110332", "open 311 complaint"],
    ],
  },
  "electrical-fire-gas": {
    yes: [
      [HPD, "17794188", "defective smoke detector"],
      [HPD, "17794187", "defective carbon monoxide detector"],
      [HPD, "17794184", "defective electrical outlet"],
      [HPD, "19341985", "unsafe electric wiring"],
      [HPD, "19350711", "no gas at range"],
      [HPD, "19233157", "defective fire escape"],
      [S311, "64817628", "311 ELECTRIC — WIRING"],
      [S311, "68764201", "311 SAFETY — SMOKE DETECTOR"],
      [S311, "62132639", "311 GENERAL — COOKING GAS"],
      [S311, "63077365", "311 APPLIANCE — ELECTRIC/GAS RANGE"],
      [DOB, "2451583", "DOB 59 Electrical Wiring: Defective/Exposed"],
      [DOB, "2335236", "DOB 65 Gas Hook-Up/Piping Illegal or Defective"],
    ],
    no: [
      [HPD, "18510787", "heat supply order mentioning gas or electrical heating"],
      [HPD, "19383649", "lead-based paint hazard"],
      [HPD, "17173548", "post a notice of CO detector requirements"],
      [HPD, "16102814", "roach infestation"],
      [S311, "69616124", "311 HEAT/HOT WATER"],
      [S311, "69827113", "311 UNSANITARY CONDITION — PESTS"],
      [DOB, "2454201", "DOB 6S elevator"],
      [DOB, "2389886", "DOB 58 boiler (a heat record)"],
    ],
  },
};

for (const [id, { yes, no }] of Object.entries(EXAMPLES) as [RuleId, NonNullable<(typeof EXAMPLES)["pests"]>][]) {
  describe(`${id} matcher (real fixture rows)`, () => {
    for (const [ds, rid, what] of yes) {
      it(`matches ${what} (${ds}:${rid})`, () => {
        expect(rule(id).matches(rec(ds as EvidenceRecord["dataset"], rid))).toBe(true);
      });
    }
    for (const [ds, rid, what] of no) {
      it(`does not match ${what} (${ds}:${rid})`, () => {
        expect(rule(id).matches(rec(ds as EvidenceRecord["dataset"], rid))).toBe(false);
      });
    }
  });
}

function make(over: Partial<EvidenceRecord> & { id: string }): EvidenceRecord {
  const dataset = over.dataset ?? HPD;
  return {
    dataset,
    date: "2025-01-15",
    status: "Close",
    open: false,
    summary: "TRACE AND REPAIR THE SOURCE AND ABATE THE VISIBLE MOLD CONDITION",
    sourceUrl: recordUrl(dataset, over.id),
    ...over,
  };
}

describe("runRules", () => {
  it("creates one stop per matching rule with area, look, ask, severity and evidence (R3.3)", () => {
    const stops = runRules([make({ id: "1" }), make({ id: "2" })]);
    expect(stops).toHaveLength(1);
    const s = stops[0];
    expect(s.ruleId).toBe("leaks-mold");
    expect(s.area).toBe("Bathroom & ceilings");
    expect(s.look).toMatch(/ceilings/);
    expect(s.ask).toContain("2 leak or mold records");
    expect(s.severity).toBe("medium");
    expect(s.evidence.map((r) => r.id)).toEqual(["2", "1"]);
    expect(s.textSource).toBe("template");
  });

  it("creates no stop for a rule with zero matches (R3.4)", () => {
    expect(runRules([])).toEqual([]);
    expect(runRules([make({ id: "1", summary: "INSTALL THE MISSING OR REPAIR/REPLACE THE DEFECTIVE WINDOW GUARD(S)" })])).toEqual([]);
  });

  it("states count, window and latest month in the facts line (R3.5)", () => {
    const [s] = runRules([make({ id: "1", date: "2022-03-04" }), make({ id: "2", date: "2026-01-14", open: true })]);
    expect(s.factsLine).toBe("2 records, Mar 2022 – Jan 2026 (1 still open). Oldest still open: since Jan 2026.");
    expect(s.ask).toContain("the latest in Jan 2026");
  });

  it("states the recent-winters pattern on the heat stop (R3.6, R10.3)", () => {
    const heat = (id: string, date: string) => make({ id, date, summary: "PROVIDE AN ADEQUATE SUPPLY OF HEAT" });
    const [s] = runRules([heat("1", "2025-01-10"), heat("2", "2025-07-10"), heat("3", "2025-11-10")], undefined, "2026-02-01");
    expect(s.ruleId).toBe("heat-hot-water");
    expect(s.facts.heatSeasonCount).toBe(2);
    expect(s.ask).toContain("3 heat or hot-water records, spread over 2 recent winters (2024–2025, 2025–2026).");
    expect(s.ask).not.toContain("heating season");
    expect(s.severity).toBe("high");

    const [one] = runRules([heat("1", "2025-11-10"), heat("2", "2025-07-10")], undefined, "2026-02-01");
    expect(one.ask).toContain("spread over 1 recent winter (2025–2026).");
    expect(one.severity).toBe("medium");

    const [old] = runRules([heat("1", "2019-01-10")], undefined, "2026-02-01");
    expect(old.ask).toContain("none of them in the recent winters");
  });

  it("uses singular wording for a single record", () => {
    const [s] = runRules([make({ id: "1", summary: "PROVIDE HOT WATER AT ALL HOT WATER FIXTURES" })]);
    expect(s.ask).toMatch(/^There is 1 heat or hot-water record,/);
    expect(s.factsLine).toBe("1 record, Jan 2025");
  });

  it("orders by severity, then count, then rule order (R3.7)", () => {
    const leak = (id: string, open = false) => make({ id, open });
    const heat = (id: string, date = "2025-01-10") => make({ id, date, summary: "PROVIDE AN ADEQUATE SUPPLY OF HEAT" });
    // both medium: more records first
    expect(runRules([leak("1"), heat("2", "2025-07-01"), heat("3", "2025-07-02")]).map((s) => s.ruleId)).toEqual([
      "heat-hot-water",
      "leaks-mold",
    ]);
    // open leak is high, so it beats more heat records
    expect(runRules([leak("1", true), heat("2", "2025-07-01"), heat("3", "2025-07-02")]).map((s) => s.ruleId)).toEqual([
      "leaks-mold",
      "heat-hot-water",
    ]);
    // same severity and count: rule order
    expect(runRules([heat("2", "2025-07-01"), leak("1")]).map((s) => s.ruleId)).toEqual(["leaks-mold", "heat-hot-water"]);
  });

  it("lets a record count toward more than one rule", () => {
    const both = make({ id: "9", summary: "WATER LEAK FROM HOT WATER RISER; NO HEAT" });
    expect(runRules([both]).map((s) => s.ruleId).sort()).toEqual(["heat-hot-water", "leaks-mold"]);
  });

  it("skips malformed records and never throws (R3.8)", () => {
    const bad = [
      null,
      42,
      "x",
      {},
      make({ id: "" }),
      { ...make({ id: "3" }), date: "01/02/2024" },
      { ...make({ id: "4" }), sourceUrl: "https://evil.example/4" },
      { ...make({ id: "5" }), summary: undefined },
      { ...make({ id: "6" }), open: "yes" },
      { ...make({ id: "7" }), dataset: "nope" },
    ];
    const stops = runRules([...bad, make({ id: "1" })] as unknown[]);
    expect(stops).toHaveLength(1);
    expect(stops[0].evidence.map((r) => r.id)).toEqual(["1"]);
    expect(runRules(undefined as unknown as unknown[])).toEqual([]);
  });

  it("skips a record for a rule whose matcher throws, and keeps going (R3.8)", () => {
    const boom = { ...rule("leaks-mold"), matches: () => { throw new Error("boom"); } };
    expect(runRules([make({ id: "1" })], [boom, rule("heat-hot-water")])).toEqual([]);
  });

  it("counts a duplicated record once", () => {
    expect(runRules([make({ id: "1" }), make({ id: "1" })])[0].facts.count).toBe(1);
  });
});

describe("runRules on the golden set", () => {
  const expected: Record<string, RuleId[]> = {
    "106-diamond-st-brooklyn": ["class-c-open", "electrical-fire-gas", "heat-hot-water", "leaks-mold"],
    "1339-lincoln-pl-brooklyn": ["electrical-fire-gas", "heat-hot-water", "leaks-mold", "pests"],
    "1530-grand-concourse-bronx": [],
    "2182-barnes-ave-bronx": ["class-c-open", "electrical-fire-gas", "heat-hot-water", "leaks-mold", "pests"],
  };
  for (const [slug, rules] of Object.entries(expected)) {
    it(`${slug}: builds ${rules.join(", ") || "no"} stops, all valid`, () => {
      const stops = runRules(goldenRecords(slug));
      expect(stops.map((s) => s.ruleId).sort()).toEqual(rules);
      for (const s of stops) expect(validateStop(s)).toEqual({ ok: true });
    });
  }
});

describe("DOB code mapping", () => {
  it("maps only codes that the official DOB table labels", async () => {
    const { DOB_CATEGORIES } = await import("@/lib/data/dob-categories");
    const { DOB_RULE_CODES } = await import("@/lib/rules/rules");
    for (const codes of Object.values(DOB_RULE_CODES)) for (const c of codes) expect(DOB_CATEGORIES[c]).toBeTruthy();
  });

  it("does not match a DOB record without a category, or a code on another dataset", () => {
    const dob = rec(DOB, "2451583");
    const r = rule("electrical-fire-gas");
    expect(r.matches({ ...dob, dobCategory: undefined })).toBe(false);
    expect(r.matches({ ...rec(HPD, "16102814"), dobCategory: "59" })).toBe(false);
  });
});
