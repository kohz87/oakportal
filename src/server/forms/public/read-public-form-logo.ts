import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readStoredFile } from "@/lib/storage/read-file";

// The workspace logo for a public form page. The public ctx is scoped to the form's own workspace, so no staff permission
// is needed (unlike the staff preview's readWorkspaceLogo). Null when the workspace has no logo.
export async function readPublicFormLogo(ctx: Ctx): Promise<{ bytes: Uint8Array; mimeType: string } | null> {
  const letterhead = await getScopedDb(ctx).workspaceLetterhead.findFirst({ select: { logoFileId: true } });
  if (!letterhead?.logoFileId) return null;
  const { file, bytes } = await readStoredFile(ctx, letterhead.logoFileId);
  return { bytes, mimeType: file.mimeType };
}
