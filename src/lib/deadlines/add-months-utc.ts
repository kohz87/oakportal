// Adds whole months to a stored date-only value, keeping the day or the last day of a shorter month.
export function addMonthsUtc(stored: Date, months: number): Date {
  const year = stored.getUTCFullYear();
  const month = stored.getUTCMonth() + months;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(stored.getUTCDate(), lastDay)));
}
