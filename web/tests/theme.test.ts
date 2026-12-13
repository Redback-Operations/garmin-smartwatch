import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// The watch uses green for "cadence in zone" (TECHNICAL_DOCUMENTATION_v3.md,
// User Interface > Color Coding). The web keeps that meaning: green is only for
// the cadence zone, never for buttons, links or the highlighted navigation.

const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");

function block(source: string, startPattern: RegExp): string {
  const start = source.search(startPattern);
  assert.notEqual(start, -1, `missing block ${startPattern}`);
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") depth++;
    if (source[i] === "}") depth--;
    if (depth === 0) return source.slice(open + 1, i);
  }
  throw new Error(`unclosed block ${startPattern}`);
}

function colours(source: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const match of source.matchAll(/(--color-[a-z-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    found.set(match[1], match[2].toLowerCase());
  }
  return found;
}

const light = colours(block(css, /^:root\s*\{/m));
const dark = colours(block(block(css, /@media \(prefers-color-scheme: dark\)/), /:root\s*\{/));

// Hue in degrees and HSL saturation (0 to 1) of a #rrggbb colour.
function hueAndSaturation(hex: string): { hue: number; saturation: number } {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lightness = (max + min) / 2;
  if (delta === 0) return { hue: 0, saturation: 0 };
  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  const sector = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return { hue: (sector * 60 + 360) % 360, saturation };
}

function isGreen(hex: string): boolean {
  const { hue, saturation } = hueAndSaturation(hex);
  return saturation > 0.2 && hue >= 75 && hue <= 165;
}

const required = ["text", "muted", "line", "bg", "surface", "surface-alt", "accent", "accent-hover", "accent-soft",
  "on-accent", "focus", "zone", "zone-soft", "danger", "danger-soft"].map((name) => `--color-${name}`);

test("defines every shared colour for both light and dark mode", () => {
  for (const [mode, values] of [["light", light], ["dark", dark]] as const) {
    for (const name of required) {
      assert.ok(values.has(name), `${mode} mode is missing ${name}`);
    }
  }
});

test("keeps buttons, links, navigation highlight and focus ring neutral, not green", () => {
  for (const [mode, values] of [["light", light], ["dark", dark]] as const) {
    for (const name of ["--color-accent", "--color-accent-hover", "--color-accent-soft", "--color-focus"]) {
      const value = values.get(name) ?? "";
      assert.equal(isGreen(value), false, `${mode} ${name} is green (${value}); green is reserved for the cadence zone`);
    }
  }
});

test("uses green for the cadence zone in both modes", () => {
  for (const [mode, values] of [["light", light], ["dark", dark]] as const) {
    for (const name of ["--color-zone", "--color-zone-soft"]) {
      const value = values.get(name) ?? "";
      assert.equal(isGreen(value), true, `${mode} ${name} should be green (${value})`);
    }
  }
});

test("recognises green and non-green colours correctly", () => {
  assert.equal(isGreen("#23735a"), true);
  assert.equal(isGreen("#22c55e"), true);
  assert.equal(isGreen("#2b3a48"), false);
  assert.equal(isGreen("#2563eb"), false);
  assert.equal(isGreen("#d5dde5"), false);
  assert.equal(isGreen("#ffffff"), false);
});
