// "1 day late" or "3 days late".
export function lateText(days: number): string {
  return days + (days === 1 ? " day late" : " days late");
}
