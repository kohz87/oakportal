import { createHash } from "node:crypto";
import type { ScopedTx } from "@/lib/db/scoped-types";

// The part of the scoped client the version needs (a transaction, or getScopedDb(ctx)).
type VersionDb = Pick<ScopedTx, "contact" | "contactDetail" | "companyContact">;

// A hash of the state a merge acts on: each contact's row version, its live email and phone details, and its live company
// links. Taken when an agent proposes a merge and again, inside the transaction, when it is applied, so a change to any of
// them in between (not just to the contact row) makes the approval stale. The same function is used on both sides.
export async function mergeContactsVersion(db: VersionDb, contactIds: readonly string[]): Promise<string> {
  const ids = [...contactIds].sort();
  const [contacts, details, links] = await Promise.all([
    db.contact.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, updatedAt: true } }),
    db.contactDetail.findMany({
      where: { contactId: { in: ids }, deletedAt: null, detailType: { in: ["EMAIL", "PHONE"] } },
      select: { id: true, contactId: true, companyId: true, detailType: true, value: true },
    }),
    db.companyContact.findMany({
      where: { contactId: { in: ids }, deletedAt: null },
      select: { id: true, contactId: true, companyId: true, relationship: true, isPrimary: true, isPoc: true },
    }),
  ]);
  const byId = <T extends { id: string }>(rows: T[]) => [...rows].sort((a, b) => a.id.localeCompare(b.id));
  const payload = JSON.stringify([
    ids,
    byId(contacts).map((row) => [row.id, row.updatedAt.toISOString()]),
    byId(details).map((row) => [row.id, row.contactId, row.companyId, row.detailType, row.value]),
    byId(links).map((row) => [row.id, row.contactId, row.companyId, row.relationship, row.isPrimary, row.isPoc]),
  ]);
  return createHash("sha256").update(payload).digest("hex");
}
