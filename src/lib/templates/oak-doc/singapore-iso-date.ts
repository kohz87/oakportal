// "2026-12-01" from a date, using the Singapore calendar day, or null for no date.
export function singaporeIsoDate(date: Date | null): string | null {
  return date ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Singapore" }).format(date) : null;
}
