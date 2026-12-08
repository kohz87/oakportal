import type { MailMessage } from "./mail-message";

// The companies a message belongs to: every company holding one of its From, To or Cc addresses (exact address, lower case). The shared
// mailbox's own address never matches (the address book is built without it), so mail between the mailbox and nobody known is not stored.
export function matchedCompanyIds(message: MailMessage, book: ReadonlyMap<string, readonly string[]>): string[] {
  const found = new Set<string>();
  for (const address of [...(message.from ? [message.from] : []), ...message.recipients]) {
    for (const companyId of book.get(address) ?? []) found.add(companyId);
  }
  return [...found];
}
