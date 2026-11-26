import type { ContactLinkRow } from "./load-contact-link";

// A personal link answers once: it is open until it is used, unlinked or past its expiry.
export function isContactLinkOpen(link: ContactLinkRow, now: Date): boolean {
  if (link.unlinkedAt !== null || link.submissionId !== null) return false;
  return link.expiresAt === null || link.expiresAt.getTime() > now.getTime();
}
