// The one signer row whose email is the signed-in person's account email, or null. Copies (CC), removed rows and more than one
// match all give null, so a hand-off is never offered for an ambiguous row.
export function findOwnSigner<T extends { type: string; email: string | null; removedAt: Date | null }>(
  recipients: readonly T[],
  email: string,
): T | null {
  const wanted = email.trim().toLowerCase();
  if (wanted === "") return null;
  const matches = recipients.filter(
    (recipient) => recipient.type === "SIGNER" && !recipient.removedAt && (recipient.email ?? "").trim().toLowerCase() === wanted,
  );
  return matches.length === 1 ? matches[0] : null;
}
