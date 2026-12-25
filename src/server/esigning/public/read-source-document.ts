import type { EsigningEnvelopeDocument } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readStoredFile } from "@/lib/storage/read-file";
import { findFileByHash } from "../find-file-by-hash";

// The original PDF bytes of one envelope document. An upload, or a file copied in from SharePoint, is the envelope's own copy. Of a vault or generated
// document it is the file that was added, found by its fingerprint: the document itself may have been changed since, which must neither reach a signer nor
// stop the signed files. The document's file of today is read only when that one is not stored; whoever stamps it compares the fingerprint again.
export async function readSourceDocument(ctx: Ctx, doc: EsigningEnvelopeDocument): Promise<Uint8Array> {
  const scoped = getScopedDb(ctx);
  let fileId = doc.storedFileId;
  if (doc.sourceKind === "VAULT" || doc.sourceKind === "GENERATED") fileId = await findFileByHash(ctx, doc.originalHash);
  if (!fileId && doc.sourceKind === "VAULT") {
    fileId = (await scoped.document.findFirst({ where: { id: doc.vaultDocumentId ?? "" }, select: { fileId: true } }))?.fileId ?? null;
  } else if (!fileId && doc.sourceKind === "GENERATED") {
    fileId = (await scoped.generatedDocument.findFirst({ where: { id: doc.generatedDocumentId ?? "" }, select: { pdfFileId: true } }))?.pdfFileId ?? null;
  }
  if (!fileId) throw new Error("The file for " + doc.fileName + " is missing.");
  const { file, bytes } = await readStoredFile(ctx, fileId);
  if (file.mimeType !== "application/pdf") throw new Error("Only PDF documents can be signed.");
  return bytes;
}
