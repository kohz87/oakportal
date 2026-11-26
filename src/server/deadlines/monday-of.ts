// The Monday on or before a "YYYY-MM-DD" day, as "YYYY-MM-DD".
export function mondayOf(dayKey: string): string {
  const d = new Date(dayKey + "T00:00:00.000Z");
  const offset = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - offset);
  return d.toISOString().slice(0, 10);
}
