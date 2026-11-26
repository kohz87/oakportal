import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { buildFormPublicUrl } from "./build-form-public-url";
import { generateFormToken } from "./generate-form-token";
import { hashFormToken } from "./hash-form-token";
import { loadFormOrThrow } from "./load-form-or-throw";
import { createContactFormLinkSchema } from "./schemas";

// A personal link for one contact to fill in a form. The token is stored hashed, and encrypted so it can be copied later.
export async function createContactFormLink(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(createContactFormLinkSchema, input);
  await requirePermission(ctx, "forms", "create");
  if (!ctx.userId) throw new PermissionError("Sign in to create a link.");
  const form = await loadFormOrThrow(ctx, data.formId);
  const contact = await getScopedDb(ctx).contact.findFirst({ where: { id: data.contactId, deletedAt: null }, select: { id: true } });
  if (!contact) throw new NotFoundError("Contact not found");
  const token = generateFormToken();
  const id = newId();
  await getScopedDb(ctx).$transaction(async (tx) => {
    await tx.contactFormLink.create({
      data: {
        id,
        workspaceId: ctx.workspaceId,
        contactId: contact.id,
        formId: form.id,
        tokenHash: hashFormToken(token),
        tokenEncrypted: encryptText(token),
        linkedById: ctx.userId as string,
      },
    });
    await writeAudit(tx, ctx, {
      action: "FORM_CONTACT_LINK_CREATED",
      resource: "forms",
      resourceId: form.id,
      summary: "Created a personal link for " + form.title,
    });
  });
  return { linkId: id, url: buildFormPublicUrl(form.publicId, { kind: "link", value: token }) };
}
