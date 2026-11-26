import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { buildFormPublicUrl } from "./build-form-public-url";
import { contactLinkRefSchema } from "./schemas";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";

// The personal link of a contact, rebuilt from its encrypted token for the Copy button.
export async function getContactFormLinkUrl(ctx: Ctx, input: unknown): Promise<string> {
  const data = parseOrThrow(contactLinkRefSchema, input);
  await requirePermission(ctx, "forms", "read");
  const scoped = getScopedDb(ctx);
  const link = await scoped.contactFormLink.findFirst({
    where: { id: data.linkId, formId: data.formId, unlinkedAt: null },
    select: { tokenEncrypted: true },
  });
  if (!link) throw new NotFoundError("Link not found");
  const form = await scoped.form.findFirst({ where: { id: data.formId }, select: { publicId: true } });
  if (!form) throw new NotFoundError("Form not found");
  return buildFormPublicUrl(form.publicId, { kind: "link", value: decryptText(link.tokenEncrypted) });
}
