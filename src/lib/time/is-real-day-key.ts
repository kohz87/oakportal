const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;

// True for a calendar day written YYYY-MM-DD that exists (2026-02-30 and 2026-13-01 do not).
export function isRealDayKey(value: string): boolean {
  const match = DAY_KEY.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
