import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";

// The stored bytes of a live document, after the read permission and the workspace scope. Used by the file route.
export async function getVaultDocumentFile(ctx: Ctx, documentId: string) {
  await requirePermission(ctx, "vault", "read");
  const document = await getScopedDb(ctx).document.findFirst({
    where: { id: documentId, deletedAt: null },
    select: { fileId: true },
  });
  if (!document) throw new NotFoundError("Document not found.");
  return readStoredFile(ctx, document.fileId);
}
