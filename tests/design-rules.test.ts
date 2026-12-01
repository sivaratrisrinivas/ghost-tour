import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Checks for .kiro/steering/design.md rules that code can prove. */
describe("design rules", () => {
  it("never disables zoom", () => {
    const layout = readFileSync("src/app/layout.tsx", "utf8");
    expect(layout).not.toMatch(/userScalable|maximumScale|user-scalable|maximum-scale/);
  });
});
