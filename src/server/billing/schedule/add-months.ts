// Adds whole months to a YYYY-MM-DD day key, clamping the day to the end of a shorter month.
export function addMonthsToDayKey(dayKey: string, months: number): string {
  const year = Number(dayKey.slice(0, 4));
  const month = Number(dayKey.slice(5, 7)) - 1;
  const day = Number(dayKey.slice(8, 10));
  const index = month + months;
  const targetYear = year + Math.floor(index / 12);
  const targetMonth = ((index % 12) + 12) % 12;
  const daysInMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const targetDay = Math.min(day, daysInMonth);
  return String(targetYear).padStart(4, "0") + "-" + String(targetMonth + 1).padStart(2, "0") + "-" + String(targetDay).padStart(2, "0");
}
