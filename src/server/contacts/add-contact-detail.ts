import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { addContactDetailSchema } from "./schemas";
import { GENERAL_DETAIL_WHERE } from "@/lib/contacts/main-contact-detail";

// Adds an email, phone, website or other detail to a live contact. Setting isPrimary clears the old primary of that type.
export async function addContactDetail(ctx: Ctx, input: unknown) {
  await requirePermission(ctx, "contacts", "update");
  const data = parseOrThrow(addContactDetailSchema, input);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const contact = await tx.contact.findFirst({ where: { id: data.contactId, deletedAt: null }, select: { id: true, fullName: true } });
    if (!contact) throw new NotFoundError("Contact not found.");
    if (data.isPrimary) {
      await tx.contactDetail.updateMany({
        where: { ...GENERAL_DETAIL_WHERE, contactId: data.contactId, detailType: data.detailType, deletedAt: null, isPrimary: true },
        data: { isPrimary: false },
      });
    }
    const detail = await tx.contactDetail.create({
      data: {
        workspaceId: ctx.workspaceId,
        contactId: data.contactId,
        detailType: data.detailType,
        value: data.value,
        label: data.label ?? null,
        description: data.description ?? null,
        purposes: data.purposes,
        isPrimary: data.isPrimary,
        isPoc: data.isPoc,
      },
    });
    await writeAudit(tx, ctx, {
      action: "CONTACT_DETAIL_ADDED",
      resource: "contacts",
      resourceId: contact.id,
      summary: "Added " + detail.detailType.toLowerCase() + " detail to " + contact.fullName,
    });
    return {
      id: detail.id,
      detailType: detail.detailType,
      value: detail.value,
      label: detail.label,
      isPrimary: detail.isPrimary,
      isPoc: detail.isPoc,
    };
  });
}
