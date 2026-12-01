import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { applyPrimaryContactDetail } from "./apply-primary-contact-detail";
import { rethrowUniqueConflict } from "./rethrow-unique-conflict";
import { contactFormDetailSchema, updateContactSchema } from "./schemas";
import { updateContactInTx } from "./update-contact-in-tx";

const detailsSchema = z.object({ email: contactFormDetailSchema.optional(), phone: contactFormDetailSchema.optional() });

// Saves the contact edit form in ONE transaction: the contact's own fields and its main email and phone. Either everything is
// saved or nothing is. A wrong email or phone (only when it differs from the saved one) is reported with the other field messages.
export async function saveContactForm(ctx: Ctx, input: { contact: unknown; email?: unknown; phone?: unknown }) {
  await requirePermission(ctx, "contacts", "update");
  const fieldErrors: Record<string, string[]> = {};
  const parsedDetails = detailsSchema.safeParse({ email: input.email, phone: input.phone });
  if (!parsedDetails.success) {
    for (const issue of parsedDetails.error.issues) (fieldErrors[String(issue.path[0] ?? "email")] ??= []).push(issue.message);
  }
  const contactParsed = updateContactSchema.safeParse(input.contact);
  if (!contactParsed.success) {
    for (const issue of contactParsed.error.issues) (fieldErrors[issue.path.join(".") || "_form"] ??= []).push(issue.message);
  }
  if (Object.keys(fieldErrors).length > 0) throw new ValidationError(undefined, fieldErrors);
  const { contactId, ...patch } = parseOrThrow(updateContactSchema, input.contact);
  const details = parseOrThrow(detailsSchema, { email: input.email, phone: input.phone });
  return getScopedDb(ctx)
    .$transaction(async (tx) => {
      const updated = await updateContactInTx(tx, ctx, contactId, patch);
      const contact = { id: contactId, fullName: updated.fullName };
      const results = {
        email: details.email ? await applyPrimaryContactDetail(tx, ctx, contact, details.email) : null,
        phone: details.phone ? await applyPrimaryContactDetail(tx, ctx, contact, details.phone) : null,
      };
      return { contact: updated, ...results };
    })
    .catch((err) => rethrowUniqueConflict(err, "Another contact already has this ID type and number."));
}
