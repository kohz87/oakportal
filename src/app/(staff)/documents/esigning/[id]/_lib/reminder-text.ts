// The reminder settings in words: "Every 2 days, up to 5, and once 3 days before expiry", or "Off". The before-expiry part needs
// an expiry.
export function reminderText(every: number | null, maxCount: number | null, before: number | null, hasExpiry: boolean): string {
  const regular = every === null ? null : "Every " + every + (every === 1 ? " day" : " days") + (maxCount ? ", up to " + maxCount : "");
  const last = before !== null && hasExpiry ? "once " + before + (before === 1 ? " day" : " days") + " before expiry" : null;
  if (regular && last) return regular + ", and " + last;
  if (regular) return regular;
  return last ? last.charAt(0).toUpperCase() + last.slice(1) : "Off";
}
