import type { ReactNode } from "react";
import type { TooltipValueType } from "recharts";

// Text shown by the cadence chart (WEB-19). "No data" matches the run review page.
const NO_DATA = "No data";

// Tooltip label: elapsed time in minutes, one decimal. Recharts types the label
// as ReactNode; anything that is not a number gives an empty label, not "NaN min".
export function formatElapsedMinutes(label: ReactNode): string {
  const isNumeric = typeof label === "number" || (typeof label === "string" && label.trim() !== "");
  const minutes = isNumeric ? Number(label) : Number.NaN;
  return Number.isFinite(minutes) ? `${minutes.toFixed(1)} min` : "";
}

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
