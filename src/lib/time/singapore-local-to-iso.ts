// "YYYY-MM-DDTHH:mm" read as Singapore wall-clock time (UTC+8, no daylight saving), returned as the ISO instant. The inverse of
// singaporeLocalMoment. Null when the text is not that shape, or is not a real date and time.
export function singaporeLocalToIso(text: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(text);
  if (!match) return null;
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  if (hour > 23 || minute > 59) return null;
  const calendar = new Date(Date.UTC(year, month - 1, day));
  if (calendar.getUTCFullYear() !== year || calendar.getUTCMonth() !== month - 1 || calendar.getUTCDate() !== day) return null;
  const singaporeOffsetHours = 8;
  return new Date(Date.UTC(year, month - 1, day, hour - singaporeOffsetHours, minute)).toISOString();
}
