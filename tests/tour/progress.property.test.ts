import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { clearedKey, nextStop, parseCleared, stopNumber, toggleCleared } from "@/lib/tour/progress";

const ORDER = ["this-flat", "class-c-open", "leaks-mold", "heat-hot-water", "pests"];
const order = fc.uniqueArray(fc.constantFrom(...ORDER, "electrical-fire-gas"), { maxLength: 6 });

describe("parseCleared (R12.4)", () => {
  it("keeps stored stops that are on this tour, in tour order", () => {
    expect(parseCleared(JSON.stringify(["pests", "leaks-mold", "gone-rule", "pests"]), ORDER)).toEqual(["leaks-mold", "pests"]);
  });
  it("ignores missing, malformed or wrong-shaped storage", () => {
    for (const raw of [null, "", "{", "42", '{"a":1}', '[1,null,{}]']) expect(parseCleared(raw, ORDER)).toEqual([]);
  });
  it("never throws and only returns tour stops, once each", () => {
    fc.assert(
      fc.property(fc.oneof(fc.string(), fc.json(), fc.constant(null)), order, (raw, o) => {
        const out = parseCleared(raw, o);
        expect(new Set(out).size).toBe(out.length);
        for (const id of out) expect(o).toContain(id);
      }),
    );
  });
  it("round-trips what toggleCleared stores", () => {
    fc.assert(
      fc.property(order, fc.array(fc.tuple(fc.constantFrom(...ORDER), fc.boolean())), (o, ops) => {
        const cleared = ops.reduce<string[]>((acc, [id, done]) => toggleCleared(o, acc, id, done), []);
        expect(parseCleared(JSON.stringify(cleared), o)).toEqual(cleared);
      }),
    );
  });
  it("keys storage by building", () => {
    expect(clearedKey("2009459")).toBe("ghost-tour:cleared:2009459");
  });
});

describe("nextStop (R12.2)", () => {
  it("goes to the next uncleared stop after the current one, wrapping", () => {
    expect(nextStop(ORDER, [], null)).toBe("this-flat");
    expect(nextStop(ORDER, [], "this-flat")).toBe("class-c-open");
    expect(nextStop(ORDER, ["leaks-mold"], "class-c-open")).toBe("heat-hot-water");
    expect(nextStop(ORDER, ["this-flat"], "pests")).toBe("class-c-open");
  });
  it("returns the current stop only when it is the last one left", () => {
    expect(nextStop(ORDER, ORDER.filter((s) => s !== "pests"), "pests")).toBe("pests");
  });
  it("returns null when everything is cleared", () => {
    expect(nextStop(ORDER, ORDER, "pests")).toBeNull();
    expect(nextStop([], [], null)).toBeNull();
  });
  it("always returns an uncleared tour stop, or null only when all are cleared", () => {
    fc.assert(
      fc.property(order, fc.subarray(ORDER), fc.option(fc.constantFrom(...ORDER)), (o, cleared, current) => {
        const next = nextStop(o, cleared, current);
        const left = o.filter((s) => !cleared.includes(s));
        if (left.length === 0) expect(next).toBeNull();
        else {
          expect(left).toContain(next);
          if (current !== null && left.length > 1) expect(next).not.toBe(current);
        }
      }),
    );
  });
});

describe("stopNumber", () => {
  it("is 1-based, 0 when off the tour", () => {
    expect(stopNumber(ORDER, "this-flat")).toBe(1);
    expect(stopNumber(ORDER, "pests")).toBe(5);
    expect(stopNumber(ORDER, null)).toBe(0);
    expect(stopNumber(ORDER, "gone")).toBe(0);
  });
});
