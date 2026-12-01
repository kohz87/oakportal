/** The read marks as stored (one per line) turned into a set. */
export function parseNotificationMarks(raw: string): Set<string> {
  return new Set(raw.split("\n").filter((line) => line !== ""));
}
