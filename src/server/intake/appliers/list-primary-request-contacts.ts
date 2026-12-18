import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { listRequestContacts, type RequestContact } from "@/server/requests/list-request-contacts";

// The company's primary contacts that have an email address of the company's own or a general one. Task stages and the agent tool mail
// them without showing the address, so one kept for another company only does not count. A document request proposal names exactly these
// people, so the approver sees who will be mailed. Nobody else is ever mailed from a proposal.
export async function listPrimaryRequestContacts(ctx: Ctx, companyId: string): Promise<RequestContact[]> {
  const withEmail = await listRequestContacts(ctx, companyId);
  if (withEmail.length === 0) return [];
  const links = await getScopedDb(ctx).companyContact.findMany({
    where: { companyId, deletedAt: null, isPrimary: true },
    select: { contactId: true },
  });
  const primary = new Set(links.map((link) => link.contactId));
  return withEmail.filter((contact) => primary.has(contact.contactId) && !contact.emailCompany);
}
