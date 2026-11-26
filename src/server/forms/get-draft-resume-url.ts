import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { buildFormPublicUrl } from "./build-form-public-url";

// The resume link of a draft, rebuilt from its encrypted token so staff can copy it again.
export async function getDraftResumeUrl(ctx: Ctx, formId: string, draftId: string): Promise<string> {
  await requirePermission(ctx, "forms", "read");
  const scoped = getScopedDb(ctx);
  const draft = await scoped.formDraft.findFirst({ where: { id: draftId, formId }, select: { draftTokenEncrypted: true } });
  if (!draft) throw new NotFoundError("Draft not found");
  const form = await scoped.form.findFirst({ where: { id: formId }, select: { publicId: true } });
  if (!form) throw new NotFoundError("Form not found");
  return buildFormPublicUrl(form.publicId, { kind: "draft", value: decryptText(draft.draftTokenEncrypted) });
}
