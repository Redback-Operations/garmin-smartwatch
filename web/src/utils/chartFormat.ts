import type { TooltipValueType } from "recharts";

// Text shown by the cadence chart (WEB-19). "No data" matches the run review page.
const NO_DATA = "No data";

// Tooltip value: cadence in steps per minute. The chart data can hold null
// cadence (CadencePoint.cadence), so null is handled as well as undefined.
export function formatCadenceValue(value: TooltipValueType | null | undefined): string {
  if (value === null || value === undefined) return NO_DATA;
  if (Array.isArray(value)) {
    return value.length === 0 ? NO_DATA : `${value.join(" to ")} spm`;
  }
  return `${value} spm`;
}

// Share of time in the target cadence zone.
export function formatPercentInZone(percent: number | null): string {
  return percent === null ? NO_DATA : `${percent.toFixed(1)}%`;
}
