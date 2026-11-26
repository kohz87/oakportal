import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { loadLiveDocument } from "./load-live-document";
import { documentRefSchema } from "./schemas";
import type { Prisma } from "@/generated/prisma/client";

// Locks the document and files a copy of its PDF in the company's vault (source GENERATED).
export async function finaliseGeneratedDocument(ctx: Ctx, input: unknown) {
  const { documentId } = parseOrThrow(documentRefSchema, input);
  await requirePermission(ctx, "generation", "update");
  const userId = ctx.userId;
  if (!userId) throw new PermissionError("Sign in to finalise a document.");
  const doc = await loadLiveDocument(ctx, documentId);
  if (doc.status !== "DRAFT") throw new ConflictError("Only a draft can be finalised.");
  if (!doc.pdfFileId) throw new ConflictError("Generate the PDF before finalising.");
  const { bytes } = await readStoredFile(ctx, doc.pdfFileId);
  const vault = await uploadVaultDocument(ctx, {
    file: { name: sanitizeFileName(doc.title) + ".pdf", type: "application/pdf", bytes },
    companyId: doc.companyId,
    source: "GENERATED",
  });
  const metadata = doc.metadata && typeof doc.metadata === "object" ? (doc.metadata as Record<string, unknown>) : {};
  const now = new Date();
  await getScopedDb(ctx).$transaction(async (tx) => {
    const result = await tx.generatedDocument.updateMany({
      where: { id: documentId, status: "DRAFT" },
      data: {
        status: "FINALIZED",
        finalizedAt: now,
        finalizedById: userId,
        unfinalizedAt: null,
        metadata: { ...metadata, vaultDocumentId: vault.documentId } as Prisma.InputJsonObject,
      },
    });
    if (result.count !== 1) throw new ConflictError("This document was changed by someone else. Refresh and try again.");
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_FINALISED",
      resource: "generation",
      resourceId: documentId,
      summary: "Finalised " + doc.title + " and filed a copy in the vault",
      after: { vaultDocumentId: vault.documentId },
    });
  });
  return { documentId, vaultDocumentId: vault.documentId };
}

