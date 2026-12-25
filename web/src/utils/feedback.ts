// WEB-12: helpers for the feedback visible vs hidden comparison.
// Each chart point has a time in minutes, a cadence, and feedback:
// 1 = feedback visible, 0 = feedback hidden, null = not recorded.

export type FeedbackPoint = {
  time: number;
  cadence: number | null;
  feedback?: number | null;
};

export type TimePeriod = {
  from: number;
  to: number;
};

// True if at least one point says whether the feedback was visible or hidden
export function hasFeedbackData(points: FeedbackPoint[]): boolean {
  for (const point of points) {
    if (point.feedback === 0 || point.feedback === 1) {
      return true;
    }
  }
  return false;
}

// The parts of the run where the feedback was hidden, so the chart can shade them.
// A period starts at the first hidden point and ends at the next point after it.
export function hiddenPeriods(points: FeedbackPoint[]): TimePeriod[] {
  const periods: TimePeriod[] = [];
  let start: number | null = null;

  for (let i = 0; i < points.length; i++) {
    const hidden = points[i].feedback === 0;

    if (hidden && start === null) {
      start = points[i].time;
    }

    if (!hidden && start !== null) {
      periods.push({ from: start, to: points[i].time });
      start = null;
    }
  }

  // The run ended while the feedback was still hidden
  if (start !== null && points.length > 0) {
    periods.push({ from: start, to: points[points.length - 1].time });
  }

  return periods;
}

// Percentage of time in the target zone, worked out separately for the time
// with feedback visible and the time with feedback hidden.
// Each gap between two points counts for the first point of the gap.
// Stops (cadence 0 or missing) are left out, the same as the main time in zone.
export function timeInZoneByFeedback(
  points: FeedbackPoint[],
  lowerLimit: number,
  upperLimit: number,
): { visible: number | null; hidden: number | null } {
  let visibleTotal = 0;
  let visibleInZone = 0;
  let hiddenTotal = 0;
  let hiddenInZone = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const cadence = points[i].cadence;
    const feedback = points[i].feedback;
    const duration = points[i + 1].time - points[i].time;

    if (cadence === null || !Number.isFinite(cadence) || cadence <= 0) continue;
    if (!Number.isFinite(duration) || duration <= 0) continue;

    const inZone = cadence >= lowerLimit && cadence <= upperLimit;

    if (feedback === 1) {
      visibleTotal += duration;
      if (inZone) visibleInZone += duration;
    } else if (feedback === 0) {
      hiddenTotal += duration;
      if (inZone) hiddenInZone += duration;
    }
  }

  let visible: number | null = null;
  if (visibleTotal > 0) {
    visible = (visibleInZone / visibleTotal) * 100;
  }

  let hidden: number | null = null;
  if (hiddenTotal > 0) {
    hidden = (hiddenInZone / hiddenTotal) * 100;
  }

  return { visible, hidden };
}
