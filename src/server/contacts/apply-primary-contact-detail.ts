import type { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError } from "@/lib/errors";
import { comparableValue } from "./comparable-value";
import type { contactFormDetailSchema } from "./schemas";
import { GENERAL_DETAIL_WHERE } from "@/lib/contacts/main-contact-detail";

export type PrimaryDetailResult = "unchanged" | "added" | "changed" | "removed";

// Sets the contact's main email or phone from the edit form, inside the caller's transaction. The detail the form was opened
// on (detailId) must still hold the value it had (expected), or a ConflictError says someone changed it. A changed value replaces
// it; a blank value removes it; a value another detail of the contact already has makes that detail the main one instead of
// adding a copy. With nothing saved before, a new value is added as the main one. Every change is audited on the contact.
export async function applyPrimaryContactDetail(
  tx: ScopedTx,
  ctx: Ctx,
  contact: { id: string; fullName: string },
  input: z.output<typeof contactFormDetailSchema>,
): Promise<PrimaryDetailResult> {
  const { detailType, value } = input;
  const word = detailType.toLowerCase();
  const live = await tx.contactDetail.findMany({
    where: { ...GENERAL_DETAIL_WHERE, contactId: contact.id, detailType, deletedAt: null },
    orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }, { createdAt: "asc" }],
  });
  const current = input.detailId ? live.find((detail) => detail.id === input.detailId) : undefined;
  if (input.detailId && (!current || current.value !== input.expected)) {
    throw new ConflictError("This " + word + " was changed by someone else while you were editing. Reload the page and try again.");
  }
  const sameValue = (detail: { value: string }) => comparableValue(detailType, detail.value) === comparableValue(detailType, value);
  const audit = (action: string, summary: string, extra: { before?: { value: string }; after?: { value: string } } = {}) =>
    writeAudit(tx, ctx, { action, resource: "contacts", resourceId: contact.id, summary, ...extra });
  const makeMain = async (id: string) => {
    await tx.contactDetail.updateMany({ where: { ...GENERAL_DETAIL_WHERE, contactId: contact.id, detailType, deletedAt: null, id: { not: id }, isPrimary: true }, data: { isPrimary: false } });
    await tx.contactDetail.update({ where: { id }, data: { isPrimary: true } });
  };

  if (!current) {
    if (value === "") return "unchanged";
    const match = live.find(sameValue);
    if (match) {
      if (match.isPrimary) return "unchanged";
      await makeMain(match.id);
      await audit("CONTACT_DETAIL_UPDATED", "Made an existing " + word + " the main one for " + contact.fullName);
      return "changed";
    }
    const created = await tx.contactDetail.create({ data: { workspaceId: ctx.workspaceId, contactId: contact.id, detailType, value, purposes: [], isPrimary: false } });
    await makeMain(created.id);
    await audit("CONTACT_DETAIL_ADDED", "Added " + word + " detail to " + contact.fullName);
    return "added";
  }
  if (value === current.value) return "unchanged";
  if (value === "") {
    await tx.contactDetail.update({ where: { id: current.id }, data: { deletedAt: new Date(), isPrimary: false } });
    await audit("CONTACT_DETAIL_REMOVED", "Removed " + word + " detail");
    return "removed";
  }
  const match = live.find((detail) => detail.id !== current.id && sameValue(detail));
  if (match) {
    await tx.contactDetail.update({ where: { id: current.id }, data: { deletedAt: new Date(), isPrimary: false } });
    await makeMain(match.id);
    await audit("CONTACT_DETAIL_UPDATED", "Changed " + word + " of " + contact.fullName + " to one already on file", { before: { value: current.value }, after: { value: match.value } });
    return "changed";
  }
  await tx.contactDetail.update({ where: { id: current.id }, data: { value } });
  await audit("CONTACT_DETAIL_UPDATED", "Changed " + word + " of " + contact.fullName, { before: { value: current.value }, after: { value } });
  return "changed";
}
