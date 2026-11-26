import type { EsigningEnvelopeDocument } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readStoredFile } from "@/lib/storage/read-file";

// The original PDF bytes of one envelope document. Vault and generated documents keep their file in StoredFile.
export async function readSourceDocument(ctx: Ctx, doc: EsigningEnvelopeDocument): Promise<Uint8Array> {
  const scoped = getScopedDb(ctx);
  let fileId: string | null = null;
  if (doc.sourceKind === "VAULT") {
    const row = await scoped.document.findFirst({ where: { id: doc.vaultDocumentId ?? "" }, select: { fileId: true } });
    fileId = row?.fileId ?? null;
  } else if (doc.sourceKind === "GENERATED") {
    const row = await scoped.generatedDocument.findFirst({ where: { id: doc.generatedDocumentId ?? "" }, select: { pdfFileId: true } });
    fileId = row?.pdfFileId ?? null;
  } else if (doc.sourceKind === "UPLOAD") {
    fileId = doc.storedFileId;
  } else {
    throw new Error("SharePoint documents are not supported for signing yet.");
  }
  if (!fileId) throw new Error("The file for " + doc.fileName + " is missing.");
  const { file, bytes } = await readStoredFile(ctx, fileId);
  if (file.mimeType !== "application/pdf") throw new Error("Only PDF documents can be signed.");
  return bytes;
}
