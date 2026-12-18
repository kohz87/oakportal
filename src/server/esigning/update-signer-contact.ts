import { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { applyPrimaryContactDetail } from "@/server/contacts/apply-primary-contact-detail";
import { comparableValue } from "@/server/contacts/comparable-value";
import { updateContactInTx } from "@/server/contacts/update-contact-in-tx";

const updateSignerContactSchema = z.object({
  contactId: z.string().min(1).max(100),
  name: z.string().trim().min(1).max(200).optional(),
  email: z.string().trim().pipe(z.email("Enter a valid email address.").max(200)).optional(),
  companyId: z.string().min(1).max(100).nullable(),
});

// Saves the name and email a signer was given back to their linked contact. An email for a company updates that company's detail; with none
// for the company, or no company, it is the contact's Main email (the primary one is set through applyPrimaryContactDetail). Nothing is
// written when the values are the same. Changes are audited on the contact.
export async function updateSignerContact(ctx: Ctx, input: unknown): Promise<void> {
  await requirePermission(ctx, "contacts", "update");
  const data = parseOrThrow(updateSignerContactSchema, input);
  if (data.name === undefined && data.email === undefined) return;
  await getScopedDb(ctx).$transaction(async (tx) => {
    const contact = await tx.contact.findFirst({ where: { id: data.contactId, deletedAt: null }, select: { id: true, fullName: true } });
    if (!contact) throw new NotFoundError("Contact not found.");
    const name = data.name ?? contact.fullName;
    if (data.name !== undefined && data.name !== contact.fullName) {
      await updateContactInTx(tx, ctx, contact.id, { fullName: data.name });
    }
    const email = data.email;
    if (email === undefined) return;
    const tied =
      data.companyId === null
        ? null
        : await tx.contactDetail.findFirst({
            where: { contactId: contact.id, companyId: data.companyId, detailType: "EMAIL", deletedAt: null },
            orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }, { createdAt: "asc" }],
          });
    if (tied) {
      if (comparableValue("EMAIL", tied.value) === comparableValue("EMAIL", email)) return;
      await tx.contactDetail.update({ where: { id: tied.id }, data: { value: email } });
      await writeAudit(tx, ctx, {
        action: "CONTACT_DETAIL_UPDATED",
        resource: "contacts",
        resourceId: contact.id,
        summary: "Changed email of " + name,
        before: { value: tied.value },
        after: { value: email },
      });
      return;
    }
    await applyPrimaryContactDetail(tx, ctx, { id: contact.id, fullName: name }, { detailType: "EMAIL", value: email, expected: "", detailId: null });
  });
}
