// The expiry choices the wizard offers, in days. Zero means the links never expire.
const CHOICES = [7, 14, 30];

// Snaps a stored expiry to the nearest choice, so a resumed draft shows a value the select can display. Zero or less is never.
export function nearestExpiry(days: number): number {
  if (days <= 0) return 0;
  return CHOICES.reduce((best, choice) => (Math.abs(choice - days) < Math.abs(best - days) ? choice : best), CHOICES[0]);
}
