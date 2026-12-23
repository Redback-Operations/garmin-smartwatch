export function canCompareSessions(
  firstRunId: string,
  secondRunId: string,
): boolean {
  return firstRunId !== "" &&
    secondRunId !== "" &&
    firstRunId !== secondRunId;
}

export function comparisonValue(
  older: number | null,
  newer: number | null,
  unit: string,
  decimals = 1,
): string {
  if (
    older === null || newer === null ||
    !Number.isFinite(older) || !Number.isFinite(newer) ||
    older <= 0 || newer <= 0
  ) return "No data";

  const difference = newer - older;
  const percentage = (difference / older) * 100;
  const sign = difference > 0 ? "+" : "";

  return `${sign}${difference.toFixed(decimals)} ${unit} (${sign}${percentage.toFixed(1)}%)`;
}
