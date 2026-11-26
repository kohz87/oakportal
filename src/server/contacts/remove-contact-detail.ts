import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { removeContactDetailSchema } from "./schemas";

// Soft-deletes a contact detail (sets deletedAt). Only details that belong to a contact can be removed here.
export async function removeContactDetail(ctx: Ctx, input: unknown) {
  await requirePermission(ctx, "contacts", "update");
  const { detailId } = parseOrThrow(removeContactDetailSchema, input);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const detail = await tx.contactDetail.findFirst({ where: { id: detailId, contactId: { not: null }, deletedAt: null } });
    if (!detail || !detail.contactId) throw new NotFoundError("Contact detail not found.");
    await tx.contactDetail.update({ where: { id: detailId }, data: { deletedAt: new Date() } });
    await writeAudit(tx, ctx, {
      action: "CONTACT_DETAIL_REMOVED",
      resource: "contacts",
      resourceId: detail.contactId,
      summary: "Removed " + detail.detailType.toLowerCase() + " detail",
    });
    return { id: detailId, removed: true };
  });
}
