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

test("zoom controls follow dark mode through the shared colours", () => {
  const zoomCss = readFileSync(new URL("../src/components/CadenceChartZoom.css", import.meta.url), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  const found = zoomCss.match(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|(?<![\w-])(?:white|black)(?![\w-])/g) ?? [];
  assert.deepEqual(found, [], `CadenceChartZoom.css has hard-coded colours: ${found.join(", ")}`);
});

test("uses only the chart's own classes, so it does not depend on other components", () => {
  const tsx = readFileSync(new URL("../src/components/CadenceChart.tsx", import.meta.url), "utf8");
  const classNames = [...tsx.matchAll(/className=(?:"([^"]*)"|\{[^}]*?"([^"]*)"[^}]*?"([^"]*)"\s*\})/g)]
    .flatMap((match) => match.slice(1).filter((value): value is string => value !== undefined))
    .flatMap((value) => value.split(/\s+/).filter(Boolean));
  assert.ok(classNames.length > 0, "no className found");
  const foreign = classNames.filter((name) => !name.startsWith("cadence-") && !name.startsWith("is-") && name !== "can-zoom");
  assert.deepEqual(foreign, []);
});

test("follows dark mode through the shared colours", () => {
  assert.match(rule(".cadence-chart"), /background: var\(--color-surface\)/);
  assert.match(rule(".cadence-chart"), /color: var\(--color-text\)/);
});
