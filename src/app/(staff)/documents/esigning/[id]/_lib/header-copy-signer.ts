// The signer the header's "Copy link" button is for: only when exactly one signer is waiting and that signer has a link. With two or
// more waiting, the header names no one and the Signing links card is the way to copy.
export function headerCopySigner<T extends { type: string; status: string; linkAvailable: boolean }>(recipients: readonly T[]): T | null {
  const waiting = recipients.filter((recipient) => recipient.type === "SIGNER" && (recipient.status === "NOTIFIED" || recipient.status === "VIEWED"));
  const only = waiting.length === 1 ? waiting[0] : undefined;
  return only && only.linkAvailable ? only : null;
}
