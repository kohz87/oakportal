import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { restoreRecordSchema } from "./schemas";

// Takes a deleted contact out of the bin. A contact that was merged into another cannot come back: its records moved.
export async function restoreContact(ctx: Ctx, input: unknown) {
  const { id } = parseOrThrow(restoreRecordSchema, input);
  await requirePermission(ctx, "contacts", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const merged = await tx.contactMergeOperation.findFirst({ where: { sourceContactIds: { has: id } }, select: { id: true } });
    if (merged) throw new ValidationError("This contact was merged into another contact and cannot be restored.");
    const before = await tx.contact.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!before) throw new NotFoundError("Deleted contact not found.");
    await tx.contact.update({ where: { id }, data: { deletedAt: null } });
    await writeAudit(tx, ctx, {
      action: "CONTACT_RESTORED",
      resource: "contacts",
      resourceId: id,
      summary: "Restored contact " + before.fullName,
    });
    return { id };
  });
}
