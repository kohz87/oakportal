import { writeAudit } from "@/lib/audit/write-audit";
import { codeInSentence } from "@/lib/labels/code-in-sentence";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { unlinkContactSchema } from "./schemas";

// Ends the active company links of a contact (one role, or all roles when none is given). Rows are kept.
export async function unlinkContactFromCompany(ctx: Ctx, input: unknown) {
  await requirePermission(ctx, "contacts", "update");
  const { companyId, contactId, relationship } = parseOrThrow(unlinkContactSchema, input);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const company = await tx.company.findFirst({ where: { id: companyId }, select: { name: true } });
    const contact = await tx.contact.findFirst({ where: { id: contactId }, select: { fullName: true } });
    const result = await tx.companyContact.updateMany({
      where: { companyId, contactId, deletedAt: null, ...(relationship ? { relationship } : {}) },
      data: { deletedAt: new Date() },
    });
    if (result.count === 0) throw new NotFoundError("No active link to end.");
    await writeAudit(tx, ctx, {
      action: "CONTACT_UNLINKED",
      resource: "contacts",
      resourceId: contactId,
      summary: "Ended " + result.count + " company role(s) for contact",
    });
    await writeAudit(tx, ctx, {
      action: "COMPANY_CONTACT_UNLINKED",
      resource: "companies",
      resourceId: companyId,
      summary: "Ended " + (contact?.fullName ?? "contact") + " as " + (relationship ? codeInSentence(relationship) : "all roles") + (company ? " at " + company.name : ""),
    });
    return { companyId, contactId, endedCount: result.count };
  });
}
