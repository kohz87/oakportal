import type { ScopedTx } from "@/lib/db/scoped-types";
import { moveResponseContacts } from "./move-response-contacts";

// Re-points everything else that references a source contact to the master: officer and shareholder positions,
// charges held (chargeHolder), note tabs, live form links, the contact on form responses
// (moveResponseContacts), pending intake items, document request recipients, screening results, vault
// document links and pinned signers. Rows are moved as they are, deleted ones included, because the foreign keys restrict a contact
// that is still referenced. A vault link the master (or an earlier source) already has for the same document is dropped, not duplicated, and
// the master is pinned as a signer once if any of them was.
export async function mergeContactReferences(tx: ScopedTx, masterId: string, sourceIds: readonly string[]) {
  const where = { contactId: { in: [...sourceIds] } };
  const officers = await tx.companyOfficer.updateMany({ where, data: { contactId: masterId } });
  const shareholders = await tx.companyShareholder.updateMany({ where, data: { contactId: masterId } });
  const charges = await tx.companyCharge.updateMany({ where: { chargeHolderId: { in: [...sourceIds] } }, data: { chargeHolderId: masterId } });
  const notes = await tx.noteTab.updateMany({ where, data: { contactId: masterId } });
  // Before form links and intake items move: it reads which contact each response shows now.
  const formResponses = await moveResponseContacts(tx, masterId, sourceIds);
  const formLinks = await tx.contactFormLink.updateMany({ where: { ...where, unlinkedAt: null }, data: { contactId: masterId } });
  const proposals = await tx.proposal.updateMany({ where: { ...where, status: "PENDING" }, data: { contactId: masterId } });
  const recipients = await tx.documentRequestRecipient.updateMany({ where, data: { contactId: masterId } });
  // An open possible match stays open with the master.
  const screenings = await tx.contactScreening.updateMany({ where, data: { contactId: masterId } });
  await tx.screeningCheck.updateMany({ where, data: { contactId: masterId } });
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
  // One pin per contact: the master keeps its own, else takes the first of the sources' pins.
  const pins = await tx.esigningPinnedSigner.findMany({
    where: { contactId: { in: [masterId, ...sourceIds] } },
    select: { id: true, contactId: true },
    orderBy: { id: "asc" },
  });
  const keptPin = pins.find((pin) => pin.contactId === masterId) ?? pins[0];
  await tx.esigningPinnedSigner.deleteMany({ where: { id: { in: pins.filter((pin) => pin.id !== keptPin?.id).map((pin) => pin.id) } } });
  const movedPins = await tx.esigningPinnedSigner.updateMany({ where, data: { contactId: masterId } });
  return {
    pinnedSigners: movedPins.count,
    officers: officers.count,
    shareholders: shareholders.count,
    charges: charges.count,
    notes: notes.count,
    formLinks: formLinks.count,
    formResponses,
    proposals: proposals.count,
    requestRecipients: recipients.count,
    documentLinks: documentLinks.count,
    screenings: screenings.count,
  };
}
