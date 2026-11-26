// "2025-11" to the last calendar day of that month, "2025-11-30". Anything else throws.
export function monthEndDayKey(month: string): string {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month);
  if (!match) throw new RangeError("Expected a month like 2025-11: " + month);
  const year = Number(match[1]);
  const monthIndex = Number(match[2]);
  const lastDay = new Date(Date.UTC(year, monthIndex, 0)).getUTCDate();
  return match[1] + "-" + match[2] + "-" + String(lastDay).padStart(2, "0");
}
