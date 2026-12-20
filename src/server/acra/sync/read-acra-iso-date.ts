// A stored ACRA date as YYYY-MM-DD, or null when it is missing or not a real date (such as "na" for an unfiled annual return).
export function readAcraIsoDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}
