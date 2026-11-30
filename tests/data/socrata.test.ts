import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { isoDay, lookbackStart, parseRowsUpdatedAt, soqlString, str } from "@/lib/data/socrata";

describe("socrata helpers", () => {
  it("soqlString always yields a single closed literal", () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const lit = soqlString(s);
        // strip doubled quotes; the only remaining quotes must be the outer pair
        const inner = lit.slice(1, -1).replace(/''/g, "");
        return lit.startsWith("'") && lit.endsWith("'") && !inner.includes("'");
      }),
    );
  });

  it("lookbackStart goes back 5 years", () => {
    expect(lookbackStart(new Date("2026-11-30T23:59:00Z"))).toBe("2021-11-30T00:00:00");
  });

  it("isoDay accepts real dates only", () => {
    expect(isoDay("2026-11-18T00:00:00.000")).toBe("2026-11-18");
    expect(isoDay("2026-02-30T00:00:00.000")).toBeNull();
    expect(isoDay("")).toBeNull();
  });

  it("parseRowsUpdatedAt", () => {
    expect(parseRowsUpdatedAt({ rowsUpdatedAt: 1796054476 })).toBe("2026-11-30T16:01:16.000Z");
    expect(parseRowsUpdatedAt({})).toBeNull();
    expect(parseRowsUpdatedAt(null)).toBeNull();
  });

  it("str never throws", () => {
    fc.assert(fc.property(fc.anything(), (v) => typeof str({ k: v }, "k") === "string"));
  });
});
