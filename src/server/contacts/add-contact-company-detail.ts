import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { comparableValue } from "./comparable-value";
import { addContactCompanyDetailSchema } from "./schemas";

// Adds an email or phone that is used only for one company of a live contact. It is a contact detail tied to that company, never the
// contact's Main one. The same value for the same company is refused; the same value for another company is allowed.
export async function addContactCompanyDetail(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  await requirePermission(ctx, "contacts", "update");
  await requirePermission(ctx, "companies", "read");
  const data = parseOrThrow(addContactCompanyDetailSchema, input);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const contact = await tx.contact.findFirst({ where: { id: data.contactId, deletedAt: null }, select: { id: true, fullName: true } });
    if (!contact) throw new NotFoundError("Contact not found.");
    const company = await tx.company.findFirst({ where: { id: data.companyId, deletedAt: null }, select: { id: true, name: true } });
    if (!company) throw new NotFoundError("Company not found.");
    const word = data.detailType.toLowerCase();
    const wanted = comparableValue(data.detailType, data.value);
    const existing = await tx.contactDetail.findMany({
      where: { contactId: contact.id, companyId: company.id, detailType: data.detailType, deletedAt: null },
      select: { value: true },
    });
    if (existing.some((detail) => comparableValue(data.detailType, detail.value) === wanted)) {
      throw new ValidationError("This contact already has that " + word + " for this company.", { value: ["This contact already has that " + word + " for this company."] });
    }
    const detail = await tx.contactDetail.create({
      data: {
        workspaceId: ctx.workspaceId,
        contactId: contact.id,
        companyId: company.id,
        detailType: data.detailType,
        value: data.value,
        label: data.label ?? null,
        purposes: [],
        isPrimary: false,
        isPoc: false,
      },
    });
    await writeAudit(tx, ctx, {
      action: "CONTACT_DETAIL_ADDED",
      resource: "contacts",
      resourceId: contact.id,
      summary: "Added " + word + " for " + company.name + " to " + contact.fullName,
    });
    return { id: detail.id };
  });
}
