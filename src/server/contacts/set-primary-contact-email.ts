import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { applyPrimaryContactDetail } from "./apply-primary-contact-detail";

const inputSchema = z.object({
  contactId: z.string().min(1).max(100),
  email: z.string().trim().pipe(z.email("Enter a valid email address.").max(200)),
});

// Makes an address the contact's main email: one already on file becomes the main one, a new one is added as the main one.
// Needs contacts update; the change is audited on the contact.
export async function setPrimaryContactEmail(ctx: Ctx, input: unknown): Promise<void> {
  await requirePermission(ctx, "contacts", "update");
  const { contactId, email } = parseOrThrow(inputSchema, input);
  await getScopedDb(ctx).$transaction(async (tx) => {
    const contact = await tx.contact.findFirst({ where: { id: contactId, deletedAt: null }, select: { id: true, fullName: true } });
    if (!contact) throw new NotFoundError("Contact not found.");
    await applyPrimaryContactDetail(tx, ctx, contact, { detailType: "EMAIL", value: email, expected: "" });
  });
}
