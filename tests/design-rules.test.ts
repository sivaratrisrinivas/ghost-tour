import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Checks for .kiro/steering/design.md rules that code can prove. */

const css = readFileSync("src/app/globals.css", "utf8");

/** Reads the `@theme` block's `--color-*` custom properties. */
function tokens(): Record<string, string> {
  const block = css.match(/@theme\s*\{([\s\S]*?)\n\}/);
  const out: Record<string, string> = {};
  for (const line of (block?.[1] ?? "").split("\n")) {
    const m = line.match(/--color-([a-z0-9-]+):\s*(#[0-9a-fA-F]{3,8})\s*;/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

function rgb(hex: string): [number, number, number] {
  let h = hex.slice(1);
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}
const channel = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : Math.pow((v / 255 + 0.055) / 1.055, 2.4));
function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map(channel);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** WCAG 2.1 contrast ratio. */
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("design rules", () => {
  it("never disables zoom", () => {
    const layout = readFileSync("src/app/layout.tsx", "utf8");
    expect(layout).not.toMatch(/userScalable|maximumScale|user-scalable|maximum-scale/);
  });

  it("has the Proof palette's tokens", () => {
    const t = tokens();
    for (const name of ["canvas", "surface", "surface-2", "hairline", "ink", "ink-2", "ink-3", "accent", "proof", "sev-high", "sev-medium", "sev-low"]) {
      expect(t[name], `--color-${name} missing from @theme`).toBeTruthy();
    }
  });

  it("every text pair clears WCAG AA (4.5:1)", () => {
    const t = tokens();
    // The four ink levels against every surface they can sit on, plus both accents and severities.
    const text = ["ink", "ink-2", "ink-3", "accent", "proof", "sev-high", "sev-medium", "sev-low"];
    const grounds = ["canvas", "surface", "surface-2"];
    const below: string[] = [];
    for (const fg of text) {
      for (const bg of grounds) {
        const r = contrast(t[fg], t[bg]);
        if (r < 4.5) below.push(`${fg} on ${bg} = ${r.toFixed(2)}`);
      }
    }
    expect(below, `below 4.5:1 — ${below.join(", ")}`).toEqual([]);
  });

  it("keeps black text readable on the accent button", () => {
    expect(contrast("#000000", tokens().accent)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps the severity scale away from the accent (design.md: a medium eyebrow must not read as the button)", () => {
    const t = tokens();
    // Severity and accent are all warm hues, so what separates them is lightness — this is the
    // metric the palette was designed against (sev-medium went #ffd60a → #c98f45, 1.06 → 1.51).
    for (const sev of ["sev-high", "sev-medium", "sev-low"]) {
      expect(contrast(t.accent, t[sev]), `${sev} is too close to accent in lightness`).toBeGreaterThanOrEqual(1.3);
    }
    expect(contrast(t.accent, t.proof), "the two accents must not be confusable with each other").toBeGreaterThanOrEqual(1.3);
  });

  it("keeps proof chromatically distinct from the neutrals it sits beside", () => {
    const t = tokens();
    // Not luminance: proof and the neutrals are deliberately matched in lightness (so a teal link
    // reads at the same weight as body text instead of shouting). What must differ is the hue —
    // measured as distance in sRGB, where ~50 is clearly a different colour to the eye.
    const distance = (a: string, b: string) => Math.sqrt(rgb(a).reduce((s, v, i) => s + (v - rgb(b)[i]) ** 2, 0));
    expect(distance(t.proof, t.ink)).toBeGreaterThanOrEqual(50);
    expect(distance(t.proof, t["ink-2"])).toBeGreaterThanOrEqual(50);
    expect(distance(t.proof, t["ink-3"])).toBeGreaterThanOrEqual(50);
  });
});