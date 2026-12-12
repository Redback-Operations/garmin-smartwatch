import assert from "node:assert/strict";
import test from "node:test";
import { NAV_ITEMS, isNavItemActive } from "../src/utils/navigation.ts";

function activeLabels(pathname: string): string[] {
  return NAV_ITEMS.filter((item) => isNavItemActive(pathname, item)).map((item) => item.label);
}

test("lists the three main pages in order", () => {
  assert.deepEqual(
    NAV_ITEMS.map((item) => [item.label, item.to]),
    [
      ["Run review", "/"],
      ["Trends", "/trends"],
      ["Upload", "/upload"],
    ],
  );
});

test("highlights exactly one link on each main page", () => {
  assert.deepEqual(activeLabels("/"), ["Run review"]);
  assert.deepEqual(activeLabels("/trends"), ["Trends"]);
  assert.deepEqual(activeLabels("/upload"), ["Upload"]);
});

test("keeps Run review highlighted on a single run page", () => {
  assert.deepEqual(activeLabels("/runs/R001_run2"), ["Run review"]);
  assert.deepEqual(activeLabels("/runs/unknown"), ["Run review"]);
});

test("highlights nothing on an unknown page", () => {
  assert.deepEqual(activeLabels("/does-not-exist"), []);
  assert.deepEqual(activeLabels("/runs"), []);
});

test("matches whole path segments only", () => {
  assert.deepEqual(activeLabels("/trends/"), ["Trends"]);
  assert.deepEqual(activeLabels("/trends/weekly"), ["Trends"]);
  assert.deepEqual(activeLabels("/trendsx"), []);
  assert.deepEqual(activeLabels("/uploads"), []);
});
