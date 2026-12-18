import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { GENERAL_DETAIL_WHERE } from "@/lib/contacts/main-contact-detail";

export type PurposeChange = { add: string[]; remove: string[]; all?: string[]; managed?: string[] };

// Which main details the same save changed (added, replaced or promoted), by type: they get the full set of ticks.
export type ChangedMains = { EMAIL?: boolean; PHONE?: boolean };

// Ticks and unticks "Finance matters" / "HR matters" (the purposes) on the contact's main email and main phone, inside the caller's
// transaction, the same two details the add form sets them on. Only what was toggled changes: other purposes on the detail are kept,
// and with nothing to add or remove nothing is touched. A main detail that this save changed or promoted is a different row from the
// one the ticks were shown on, so it gets every ticked box (and none of the unticked ones), other purposes on it kept. Every change is
// audited on the contact.
export async function applyContactPurposes(tx: ScopedTx, ctx: Ctx, contact: { id: string; fullName: string }, change: PurposeChange, changed: ChangedMains = {}): Promise<void> {
  const toggled = change.add.length > 0 || change.remove.length > 0;
  for (const detailType of ["EMAIL", "PHONE"] as const) {
    if (!toggled && !changed[detailType]) continue;
    const [main] = await tx.contactDetail.findMany({
      where: { ...GENERAL_DETAIL_WHERE, contactId: contact.id, detailType, deletedAt: null },
      orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }, { createdAt: "asc" }],
      take: 1,
    });
    if (!main) continue;
    const managed = change.managed ?? [];
    const next = changed[detailType]
      ? [...main.purposes.filter((purpose) => !managed.includes(purpose)), ...(change.all ?? []).filter((purpose) => managed.includes(purpose))]
      : [...main.purposes.filter((purpose) => !change.remove.includes(purpose)), ...change.add.filter((purpose) => !main.purposes.includes(purpose))];
    if (next.length === main.purposes.length && next.every((purpose) => main.purposes.includes(purpose))) continue;
    await tx.contactDetail.update({ where: { id: main.id }, data: { purposes: next } });
    await writeAudit(tx, ctx, {
      action: "CONTACT_DETAIL_UPDATED",
      resource: "contacts",
      resourceId: contact.id,
      summary: "Changed what the " + detailType.toLowerCase() + " of " + contact.fullName + " is used for",
      before: { purposes: main.purposes },
      after: { purposes: next },
    });
  }
}
