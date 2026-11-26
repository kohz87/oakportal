import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";

// The logo bytes and type for the preview, or null when no logo is set.
export async function readWorkspaceLogo(ctx: Ctx): Promise<{ bytes: Uint8Array; mimeType: string } | null> {
  await requirePermission(ctx, "workspace", "read");
  const letterhead = await getScopedDb(ctx).workspaceLetterhead.findFirst({ select: { logoFileId: true } });
  if (!letterhead?.logoFileId) return null;
  const { file, bytes } = await readStoredFile(ctx, letterhead.logoFileId);
  return { bytes, mimeType: file.mimeType };
}
