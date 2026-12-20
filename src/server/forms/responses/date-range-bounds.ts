const SINGAPORE_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// The instants bounding a Singapore day range (UTC+8, no daylight saving): gte is the start of the first day, lt the start of the day after
// the last. Either side is null when its day key is null.
export function dateRangeBounds(from: string | null, to: string | null): { gte: Date | null; lt: Date | null } {
  return {
    gte: from === null ? null : new Date(Date.parse(from + "T00:00:00Z") - SINGAPORE_OFFSET_MS),
    lt: to === null ? null : new Date(Date.parse(to + "T00:00:00Z") + DAY_MS - SINGAPORE_OFFSET_MS),
  };
}
