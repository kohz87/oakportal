import { writeAudit } from "@/lib/audit/write-audit";
import { codeInSentence } from "@/lib/labels/code-in-sentence";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { linkContactSchema } from "./schemas";

// Links a contact to a company under a role. A link ended earlier with the same role is reactivated.
export async function linkContactToCompany(ctx: Ctx, input: unknown) {
  await requirePermission(ctx, "contacts", "update");
  const data = parseOrThrow(linkContactSchema, input);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const company = await tx.company.findFirst({ where: { id: data.companyId, deletedAt: null }, select: { id: true, name: true } });
    if (!company) throw new NotFoundError("Company not found.");
    const contact = await tx.contact.findFirst({ where: { id: data.contactId, deletedAt: null }, select: { id: true, fullName: true } });
    if (!contact) throw new NotFoundError("Contact not found.");
    // The role is matched ignoring case ("DIRECTOR" and "Director" are one role). An active match refuses the link; otherwise the most
    // recently ended match is brought back, so there is never a second active link for the same role.
    const matches = await tx.companyContact.findMany({
      where: { companyId: data.companyId, contactId: data.contactId, relationship: { equals: data.relationship, mode: "insensitive" } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    const active = matches.find((link) => link.deletedAt === null);
    const existing = active ?? matches[0];
    if (active) {
      throw new ConflictError("This contact already holds that role at the company.");
    }
    const link = existing
      ? await tx.companyContact.update({
          where: { id: existing.id },
          data: { deletedAt: null, isPrimary: data.isPrimary, isPoc: data.isPoc },
        })
      : await tx.companyContact.create({
          data: {
            workspaceId: ctx.workspaceId,
            companyId: data.companyId,
            contactId: data.contactId,
            relationship: data.relationship,
            isPrimary: data.isPrimary,
            isPoc: data.isPoc,
          },
        });
    await writeAudit(tx, ctx, {
      action: "CONTACT_LINKED",
      resource: "contacts",
      resourceId: contact.id,
      summary: "Linked " + contact.fullName + " to " + company.name + " as " + codeInSentence(data.relationship),
    });
    await writeAudit(tx, ctx, {
      action: "COMPANY_CONTACT_LINKED",
      resource: "companies",
      resourceId: company.id,
      summary: "Linked " + contact.fullName + " as " + codeInSentence(data.relationship),
    });
    return {
      linkId: link.id,
      companyId: company.id,
      contactId: contact.id,
      relationship: link.relationship,
      isPrimary: link.isPrimary,
      isPoc: link.isPoc,
    };
  });
}
