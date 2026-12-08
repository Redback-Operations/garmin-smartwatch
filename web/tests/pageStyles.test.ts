import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Page styles must use the shared colour variables from index.css, so every
// page looks the same and follows dark mode. Hard-coded colours are what left
// the Upload card white on a dark page before WEB-19.

const pageStyles = ["../src/pages/Upload.css", "../src/pages/RunDetail.css"].map((path) => ({
  path,
  css: readFileSync(new URL(path, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, ""),
}));

// Colour keywords count only as whole values, so "white-space" is not a colour.
const hardCodedColour = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|(?<![\w-])(?:white|black)(?![\w-])/g;

test("detects hard-coded colours but not property names", () => {
  const sample = "a { color: white; background: #fff; border-color: rgb(0 0 0); white-space: nowrap; }";
  assert.deepEqual(sample.match(hardCodedColour), ["white", "#fff", "rgb("]);
  assert.equal("b { color: var(--color-text); white-space: pre; }".match(hardCodedColour), null);
});

test("page styles use only the shared colour variables", () => {
  for (const { path, css } of pageStyles) {
    const found = css.match(hardCodedColour) ?? [];
    assert.deepEqual(found, [], `${path} has hard-coded colours: ${found.join(", ")}`);
  }
});

test("page styles do not use the cadence zone green", () => {
  for (const { path, css } of pageStyles) {
    assert.equal(css.includes("--color-zone"), false, `${path} uses --color-zone, which is only for the cadence zone`);
  }
});

test("page styles do not load their own fonts", () => {
  for (const { path, css } of pageStyles) {
    assert.equal(/font-family/.test(css), false, `${path} sets its own font-family; use the shared font from index.css`);
  }
});
