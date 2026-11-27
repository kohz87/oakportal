// A YYYY-MM-DD day key as the UTC midnight of that day, the form formatDate reads.
export function dayDate(dayKey: string): Date {
  return new Date(dayKey + "T00:00:00.000Z");
}
