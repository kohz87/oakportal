// Keeps a "YYYY-MM-DD" day inside the bounds: min when it is earlier, max when it is later. Empty or missing bounds are ignored.
// Day keys compare correctly as strings.
export function clampDay(day: string, min?: string, max?: string): string {
  if (min && day < min) return min;
  if (max && day > max) return max;
  return day;
}
