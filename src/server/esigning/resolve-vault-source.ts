import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import type { ResolvedSource } from "./resolved-source";

// Reads the PDF of a live vault document, after the vault read permission. The envelope keeps a reference, not a copy.
export async function resolveVaultSource(ctx: Ctx, vaultDocumentId: string): Promise<ResolvedSource> {
  await requirePermission(ctx, "vault", "read");
  const document = await getScopedDb(ctx).document.findFirst({
    where: { id: vaultDocumentId, deletedAt: null },
    select: { id: true, fileName: true, fileId: true },
  });
  if (!document) throw new NotFoundError("Vault document not found.");
  const { bytes } = await readStoredFile(ctx, document.fileId);
  return { fileName: document.fileName, bytes, vaultDocumentId: document.id, generatedDocumentId: null };
}
