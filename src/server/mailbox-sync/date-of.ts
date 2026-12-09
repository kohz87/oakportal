// The date of a Graph time text, or null when it is missing or not a date.
export function dateOf(value: string | null | undefined): Date | null {
  if (typeof value !== "string") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
