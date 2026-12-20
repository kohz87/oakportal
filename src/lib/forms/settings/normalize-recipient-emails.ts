// Recipient emails as they are stored: trimmed, lower-cased, blank and repeated ones dropped (the first one keeps its place).
// Items that are not text are dropped.
export function normalizeRecipientEmails(items: unknown[]): string[] {
  const emails = items
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().toLowerCase())
    .filter((email) => email !== "");
  return [...new Set(emails)];
}
