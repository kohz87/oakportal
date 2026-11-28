import type { ScopedTx } from "@/lib/db/scoped-types";

// Re-points everything else that references a source contact to the master: officer and shareholder positions,
// charges held (chargeHolder), note tabs, live form links, pending intake items, document request recipients and vault
// document links. Rows are moved as they are, deleted ones included, because the foreign keys restrict a contact
// that is still referenced. A vault link the master (or an earlier source) already has for the same document is dropped, not duplicated.
export async function mergeContactReferences(tx: ScopedTx, masterId: string, sourceIds: readonly string[]) {
  const where = { contactId: { in: [...sourceIds] } };
  const officers = await tx.companyOfficer.updateMany({ where, data: { contactId: masterId } });
  const shareholders = await tx.companyShareholder.updateMany({ where, data: { contactId: masterId } });
  const charges = await tx.companyCharge.updateMany({ where: { chargeHolderId: { in: [...sourceIds] } }, data: { chargeHolderId: masterId } });
  const notes = await tx.noteTab.updateMany({ where, data: { contactId: masterId } });
  const formLinks = await tx.contactFormLink.updateMany({ where: { ...where, unlinkedAt: null }, data: { contactId: masterId } });
  const proposals = await tx.proposal.updateMany({ where: { ...where, status: "PENDING" }, data: { contactId: masterId } });
  const recipients = await tx.documentRequestRecipient.updateMany({ where, data: { contactId: masterId } });
  // One link per document: drop a source link when the master, or an earlier source, already holds that document.
  const links = await tx.documentContactLink.findMany({
    where: { contactId: { in: [masterId, ...sourceIds] } },
    select: { id: true, documentId: true, contactId: true },
    orderBy: { id: "asc" },
  });
  const kept = new Set(links.filter((link) => link.contactId === masterId).map((link) => link.documentId));
  const duplicateIds: string[] = [];
  for (const link of links) {
    if (link.contactId === masterId) continue;
    if (kept.has(link.documentId)) duplicateIds.push(link.id);
    else kept.add(link.documentId);
  }
  await tx.documentContactLink.deleteMany({ where: { id: { in: duplicateIds } } });
  const documentLinks = await tx.documentContactLink.updateMany({ where, data: { contactId: masterId } });
  return {
    officers: officers.count,
    shareholders: shareholders.count,
    charges: charges.count,
    notes: notes.count,
    formLinks: formLinks.count,
    proposals: proposals.count,
    requestRecipients: recipients.count,
    documentLinks: documentLinks.count,
  };
}
