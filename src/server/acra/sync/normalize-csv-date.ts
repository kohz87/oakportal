// A CSV date (DD/MM/YYYY) as YYYY-MM-DD, so values sort and filter by day. Anything else (such as "na") is returned trimmed.
export function normalizeCsvDate(value: string): string {
  const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return value.trim();
  return `${match[3]}-${match[2]}-${match[1]}`;
}
