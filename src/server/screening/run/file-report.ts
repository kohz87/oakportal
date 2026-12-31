import type { StoredFile } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { filedCopyProcessingData } from "@/server/vault/filed-copy-processing-data";

export interface ReportPlace {
  /** The company the check was started from, or null for one started on a contact. */
  companyId: string | null;
  contactId: string | null;
  requestedById: string;
}

// Files a stored report as a document, in the Screening folder (vaultFolderOf goes by the type), linked to the contact it is about. Nothing reads it by AI. Gives the document's id.
export async function fileReport(tx: ScopedTx, ctx: Ctx, file: StoredFile, { companyId, contactId, requestedById }: ReportPlace): Promise<string> {
  const { workspaceId } = ctx;
  const { id } = await tx.document.create({
    data: { workspaceId, companyId, fileId: file.id, documentType: "Sentroweb screening report", fileName: file.name, originalFileName: file.name, uploadedByName: "Sentroweb check" },
    select: { id: true },
  });
  await tx.processingDocument.create({ data: { ...filedCopyProcessingData(workspaceId, id, file.sha256), pipelineStatus: "FILED_NOT_READ" } });
  if (contactId) await tx.documentContactLink.create({ data: { workspaceId, documentId: id, contactId, createdById: requestedById } });
  return id;
}
