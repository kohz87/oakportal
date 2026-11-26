const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "31 Dec" for day 31 and month 12. Null when either part is missing or the month is not 1-12.
export function fyeLabel(day: number | null, month: number | null): string | null {
  if (!day || !month) return null;
  const name = MONTHS[month - 1];
  if (!name) return null;
  return `${day} ${name}`;
}
