import { describe, expect, it } from "vitest";
import fc from "fast-check";

describe("toolchain smoke test", () => {
  it("runs vitest and fast-check", () => {
    fc.assert(fc.property(fc.integer(), (n) => n + 0 === n));
    expect(true).toBe(true);
  });
});
