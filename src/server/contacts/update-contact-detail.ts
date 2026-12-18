import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { comparableValue } from "./comparable-value";
import { newContactDetailSchema, updateContactDetailSchema } from "./schemas";

// Edits the value and purpose of a contact's email, phone or other detail, general or tied to a company. The Main flag and the company
// stay as they are. A changed value is checked for its type, and refused when the same value already exists for that contact and company.
export async function updateContactDetail(ctx: Ctx, input: unknown): Promise<void> {
  await requirePermission(ctx, "contacts", "update");
  const data = parseOrThrow(updateContactDetailSchema, input);
  const label = data.label || null;
  await getScopedDb(ctx).$transaction(async (tx) => {
    const detail = await tx.contactDetail.findFirst({ where: { id: data.detailId, contactId: { not: null }, deletedAt: null } });
    if (!detail || !detail.contactId) throw new NotFoundError("Contact detail not found.");
    const contact = await tx.contact.findFirst({ where: { id: detail.contactId, deletedAt: null }, select: { id: true, fullName: true } });
    if (!contact) throw new NotFoundError("Contact detail not found.");
    if (data.value === detail.value && label === (detail.label ?? null)) return;
    const word = { EMAIL: "email", PHONE: "phone", WEBSITE: "website", OTHER: "detail" }[detail.detailType];
    if (data.value !== detail.value && (detail.detailType === "EMAIL" || detail.detailType === "PHONE")) {
      parseOrThrow(newContactDetailSchema, { detailType: detail.detailType, value: data.value });
      const wanted = comparableValue(detail.detailType, data.value);
      const others = await tx.contactDetail.findMany({
        where: { contactId: contact.id, companyId: detail.companyId, detailType: detail.detailType, deletedAt: null, id: { not: detail.id } },
        select: { value: true },
      });
      if (others.some((other) => comparableValue(detail.detailType, other.value) === wanted)) {
        const message = "This contact already has that " + word + ".";
        throw new ValidationError(message, { value: [message] });
      }
    }
    await tx.contactDetail.update({ where: { id: detail.id }, data: { value: data.value, label } });
    await writeAudit(tx, ctx, {
      action: "CONTACT_DETAIL_UPDATED",
      resource: "contacts",
      resourceId: contact.id,
      summary: (data.value === detail.value ? "Changed the purpose of the " : "Changed ") + word + " of " + contact.fullName,
      before: { value: detail.value, label: detail.label },
      after: { value: data.value, label },
    });
  });
}
