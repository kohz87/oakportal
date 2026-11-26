import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The recipients of a draft whose contact or officer link does not belong to the company the draft is moving to.
// Officers belong to one company; a contact belongs to a company through a live company-contact link.
export async function findLinksToClear(ctx: Ctx, envelopeId: string, newCompanyId: string | null): Promise<string[]> {
  const scoped = getScopedDb(ctx);
  const linked = await scoped.esigningEnvelopeRecipient.findMany({
    where: { envelopeId, removedAt: null, OR: [{ contactId: { not: null } }, { officerId: { not: null } }] },
    select: { id: true, contactId: true, officerId: true },
  });
  if (linked.length === 0) return [];
  if (newCompanyId === null) return linked.map((row) => row.id);
  const [officers, contacts] = await Promise.all([
    scoped.companyOfficer.findMany({ where: { companyId: newCompanyId }, select: { id: true } }),
    scoped.companyContact.findMany({ where: { companyId: newCompanyId, deletedAt: null }, select: { contactId: true } }),
  ]);
  const officerIds = new Set(officers.map((row) => row.id));
  const contactIds = new Set(contacts.map((row) => row.contactId));
  return linked
    .filter((row) => (row.officerId && !officerIds.has(row.officerId)) || (row.contactId && !row.officerId && !contactIds.has(row.contactId)))
    .map((row) => row.id);
}
