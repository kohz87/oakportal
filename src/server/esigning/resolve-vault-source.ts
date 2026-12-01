import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { readableFileName } from "@/lib/labels/readable-file-name";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { loadCompanyNames } from "@/server/vault/load-company-names";
import type { ResolvedSource } from "./resolved-source";

// Reads the PDF of a live vault document, after the vault read permission. The envelope keeps a reference, not a copy.
// A file whose own name is only a code gets its readable name (category, company, date) on the envelope, so the signer's
// page, the certificate and the menus do not show a code.
export async function resolveVaultSource(ctx: Ctx, vaultDocumentId: string): Promise<ResolvedSource> {
  await requirePermission(ctx, "vault", "read");
  const document = await getScopedDb(ctx).document.findFirst({
    where: { id: vaultDocumentId, deletedAt: null },
    select: { id: true, fileName: true, originalFileName: true, fileId: true, category: true, companyId: true, createdAt: true },
  });
  if (!document) throw new NotFoundError("Vault document not found.");
  const { bytes } = await readStoredFile(ctx, document.fileId);
  const companyName = document.companyId ? ((await loadCompanyNames(ctx, [document.companyId])).get(document.companyId) ?? null) : null;
  const readable = readableFileName({ fileName: document.fileName, originalFileName: maskIdText(document.originalFileName), category: document.category, companyName, createdAt: document.createdAt });
  return { fileName: readable === document.fileName || readable === maskIdText(document.originalFileName) ? readable : readable + ".pdf", bytes, vaultDocumentId: document.id, generatedDocumentId: null };
}
