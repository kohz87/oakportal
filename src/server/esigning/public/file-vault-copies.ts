import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { filedCopyProcessingData } from "@/server/vault/filed-copy-processing-data";
import type { CompletionBundle } from "./load-completion-bundle";

export interface VaultCopyInput {
  documentId: string;
  name: string;
  storedFileId: string;
  originalFileName: string;
}

// Files the signed copies and the certificate into the vault: the envelope's company, or no company for ad hoc envelopes.
// Each document is created together with its processing record in one transaction, so none is left without one.
export async function fileVaultCopies(
  ctx: Ctx,
  bundle: CompletionBundle,
  signed: VaultCopyInput[],
  certificate: { name: string; storedFileId: string },
): Promise<void> {
  const scoped = getScopedDb(ctx);
  const companyId = bundle.envelope.companyId;
  const copies = [
    ...signed.map((copy) => ({ storedFileId: copy.storedFileId, documentType: "E-signed document", fileName: copy.name, originalFileName: copy.originalFileName })),
    { storedFileId: certificate.storedFileId, documentType: "Signing certificate", fileName: certificate.name, originalFileName: certificate.name },
  ];
  const files = await scoped.storedFile.findMany({
    where: { id: { in: copies.map((copy) => copy.storedFileId) } },
    select: { id: true, sha256: true },
  });
  const hashes = new Map(files.map((file) => [file.id, file.sha256]));
  for (const copy of copies) {
    await scoped.$transaction(async (tx) => {
      const document = await tx.document.create({
        data: {
          workspaceId: ctx.workspaceId,
          companyId,
          fileId: copy.storedFileId,
          documentType: copy.documentType,
          fileName: copy.fileName,
          originalFileName: copy.originalFileName,
          uploadedByName: "E-signing",
        },
      });
      await tx.processingDocument.create({
        data: filedCopyProcessingData(ctx.workspaceId, document.id, hashes.get(copy.storedFileId) ?? null),
      });
    });
  }
}
