import { comparableValue } from "./comparable-value";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Moves the live details of the sources onto the master. Deleted details stay with the source.
// A detail the master already has (same type, company and value) is folded in: purposes and point-of-contact are kept
// and the source copy is soft-deleted. At most one primary per type and company stays: the master's own, else the first moved one.
export async function mergeContactDetails(tx: ScopedTx, masterId: string, sourceIds: readonly string[]) {
  const rows = await tx.contactDetail.findMany({
    where: { contactId: { in: [masterId, ...sourceIds] }, deletedAt: null },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  const masterRows = rows.filter((row) => row.contactId === masterId);
  // A detail tied to a company is a different detail from a general one, or another company's, with the same value.
  const slotOf = (row: { detailType: string; companyId: string | null }) => row.detailType + "\0" + (row.companyId ?? "");
  const keyOf = (row: { detailType: string; companyId: string | null; value: string }) => slotOf(row) + "\0" + comparableValue(row.detailType, row.value);
  const survivors = new Map(masterRows.map((row) => [keyOf(row), row]));
  const primaryTaken = new Set(masterRows.filter((row) => row.isPrimary).map(slotOf));
  let moved = 0;
  let folded = 0;
  for (const row of rows.filter((r) => r.contactId !== masterId)) {
    const survivor = survivors.get(keyOf(row));
    if (survivor) {
      const purposes = [...new Set([...survivor.purposes, ...row.purposes])].sort();
      const merged = { purposes, isPoc: survivor.isPoc || row.isPoc };
      await tx.contactDetail.update({ where: { id: survivor.id }, data: merged });
      survivors.set(keyOf(row), { ...survivor, ...merged });
      await tx.contactDetail.update({ where: { id: row.id }, data: { deletedAt: new Date(), isPrimary: false } });
      folded++;
      continue;
    }
    const isPrimary = row.isPrimary && !primaryTaken.has(slotOf(row));
    if (isPrimary) primaryTaken.add(slotOf(row));
    await tx.contactDetail.update({ where: { id: row.id }, data: { contactId: masterId, isPrimary } });
    survivors.set(keyOf(row), { ...row, contactId: masterId, isPrimary });
    moved++;
  }
  return { moved, folded };
}
