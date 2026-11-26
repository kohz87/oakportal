import type { ScopedTx } from "./scoped-tx";

// Re-points everything else that references a source contact to the master: officer and shareholder positions,
// charges held (chargeHolder) and note tabs. Rows are moved as they are, deleted ones included, because the
// foreign keys restrict a contact that is still referenced.
export async function mergeContactReferences(tx: ScopedTx, masterId: string, sourceIds: readonly string[]) {
  const where = { contactId: { in: [...sourceIds] } };
  const officers = await tx.companyOfficer.updateMany({ where, data: { contactId: masterId } });
  const shareholders = await tx.companyShareholder.updateMany({ where, data: { contactId: masterId } });
  const charges = await tx.companyCharge.updateMany({ where: { chargeHolderId: { in: [...sourceIds] } }, data: { chargeHolderId: masterId } });
  const notes = await tx.noteTab.updateMany({ where, data: { contactId: masterId } });
  return { officers: officers.count, shareholders: shareholders.count, charges: charges.count, notes: notes.count };
}
