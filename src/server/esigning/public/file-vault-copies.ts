import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { CompletionBundle } from "./load-completion-bundle";

export interface VaultCopyInput {
  documentId: string;
  name: string;
  storedFileId: string;
  originalFileName: string;
}

// Files the signed copies and the certificate into the vault: the envelope's company, or no company for ad hoc envelopes.
export async function fileVaultCopies(
  ctx: Ctx,
  bundle: CompletionBundle,
  signed: VaultCopyInput[],
  certificate: { name: string; storedFileId: string },
): Promise<void> {
  const scoped = getScopedDb(ctx);
  const companyId = bundle.envelope.companyId;
  for (const copy of signed) {
    await scoped.document.create({
      data: {
        workspaceId: ctx.workspaceId,
        companyId,
        fileId: copy.storedFileId,
        documentType: "E-signed document",
        fileName: copy.name,
        originalFileName: copy.originalFileName,
        uploadedByName: "E-signing",
      },
    });
  }
  await scoped.document.create({
    data: {
      workspaceId: ctx.workspaceId,
      companyId,
      fileId: certificate.storedFileId,
      documentType: "Signing certificate",
      fileName: certificate.name,
      originalFileName: certificate.name,
      uploadedByName: "E-signing",
    },
  });
}
