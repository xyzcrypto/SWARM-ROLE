import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Premium redesign, Step 1: the theme tokens in src/app/premium/premium-tokens.css.
//
// Readability is a property of PAIRS, not of single colors, so this checks every
// text-on-background pair a premium component is allowed to use, in both
// themes, against WCAG AA (4.5:1 for normal text). It reads the real CSS file,
// so a value changed there is a value checked here.

const css = readFileSync(resolve(__dirname, "../../app/premium/premium-tokens.css"), "utf8");

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  expect(start, `${selector} block`).toBeGreaterThan(-1);
  const body = css.slice(start, css.indexOf("\n}", start));
  const vars: Record<string, string> = {};
  for (const m of body.matchAll(/--(pm-[a-z0-9-]+):\s*([^;]+);/g)) vars[m[1]] = m[2].trim();
  return vars;
}

type RGBA = [number, number, number, number];

function parse(c: string): RGBA {
  const hex = c.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  const rgba = c.match(/^rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\s*\)$/);
  if (rgba) return [+rgba[1], +rgba[2], +rgba[3], +rgba[4]];
  throw new Error(`unparsed color ${c}`);
}

// A translucent tint is seen over whatever is behind it; composite it first.
function over(top: RGBA, under: RGBA): RGBA {
  const a = top[3];
  return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1) as RGBA;
}

function luminance([r, g, b]: RGBA): number {
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function ratio(a: RGBA, b: RGBA): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// [text token, background token, background composited over]
const PAIRS: [string, string, string?][] = [
  ...["pm-text", "pm-text-muted", "pm-text-subtle"].flatMap((t) =>
    ["pm-bg", "pm-surface", "pm-surface-2"].map((bg) => [t, bg] as [string, string])
  ),
  ["pm-on-primary", "pm-primary"],
  ["pm-on-primary", "pm-primary-hover"],
  ...["pm-gold", "pm-emerald", "pm-purple"].flatMap((t) => [
    [t, "pm-surface"] as [string, string],
    [t, "pm-bg"] as [string, string],
  ]),
  // Accent text on its own soft tint (pills, icon tiles), tint over a card.
  ["pm-gold", "pm-gold-soft", "pm-surface"],
  ["pm-emerald", "pm-emerald-soft", "pm-surface"],
  ["pm-purple", "pm-purple-soft", "pm-surface"],
  ["pm-sidebar-text", "pm-sidebar"],
  ["pm-sidebar-muted", "pm-sidebar"],
  ["pm-sidebar-active-text", "pm-sidebar-active"],
];

describe.each([
  ["light", ".pm-root"],
  ["dark", ".dark .pm-root"],
])("premium tokens, %s theme", (_name, selector) => {
  const vars = block(selector);
  const color = (name: string) => {
    expect(vars[name], `--${name} in ${selector}`).toBeDefined();
    return parse(vars[name]);
  };

  it.each(PAIRS)("%s on %s reads at AA (4.5:1)", (text, bg, base) => {
    const ground = base ? over(color(bg), color(base)) : color(bg);
    expect(ratio(color(text), ground)).toBeGreaterThanOrEqual(4.5);
  });

  it("defines the same token names as the other theme", () => {
    const light = Object.keys(block(".pm-root")).sort();
    expect(Object.keys(vars).sort()).toEqual(light);
  });
});

describe("premium tokens are wired to Tailwind", () => {
  const config = readFileSync(resolve(__dirname, "../../../tailwind.config.ts"), "utf8");
  it("every pm-* color in Tailwind points at a token the CSS defines", () => {
    const defined = new Set(Object.keys(block(".pm-root")));
    const used = [...config.matchAll(/var\(--(pm-[a-z0-9-]+)\)/g)].map((m) => m[1]);
    expect(used.length).toBeGreaterThan(20);
    for (const name of used) expect(defined.has(name), `--${name}`).toBe(true);
  });
});
