import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Green means "cadence in zone", as on the watch. On the chart, the
// "Time in target zone" figure is the zone result, so it uses the zone green;
// the neutral accent (buttons, navigation) must not be used on the chart.

const css = readFileSync(new URL("../src/components/CadenceChart.css", import.meta.url), "utf8");

function rule(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `missing rule ${selector}`);
  return css.slice(start, css.indexOf("}", start));
}

test("highlights time in target zone with the zone green", () => {
  assert.match(rule(".cadence-chart-stat.is-highlight"), /var\(--color-zone-soft\)/);
  assert.match(rule(".cadence-chart-stat.is-highlight"), /var\(--color-zone\)/);
  assert.match(rule(".cadence-chart-stat.is-highlight .cadence-chart-stat-value"), /var\(--color-zone\)/);
});

test("does not use the neutral accent on the chart", () => {
  assert.equal(css.includes("--color-accent"), false);
});

test("follows dark mode through the shared colours", () => {
  assert.match(rule(".cadence-chart"), /background: var\(--color-surface\)/);
  assert.match(rule(".cadence-chart"), /color: var\(--color-text\)/);
});
