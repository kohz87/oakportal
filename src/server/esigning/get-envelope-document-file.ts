import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadEnvelope } from "./load-envelope";
import { envelopeDocumentRefSchema } from "./schemas";

// The original PDF of one envelope document. Vault and generated sources also need their own read permission. Of a generated document, an envelope that is no longer a draft shows
// the file it went out with, found by its fingerprint: the document itself may have been unlocked, written in and finalised again since. When that file is gone, it says so.
// The source rows are read one by one: the scoped client does not allow nested selects.
export async function getEnvelopeDocumentFile(
  ctx: Ctx,
  input: unknown,
): Promise<{ bytes: Uint8Array; type: string; name: string }> {
  const data = parseOrThrow(envelopeDocumentRefSchema, input);
  await requirePermission(ctx, "esigning", "read");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  const scoped = getScopedDb(ctx);
  const document = await scoped.esigningEnvelopeDocument.findFirst({
    where: { id: data.envelopeDocumentId, envelopeId: envelope.id },
    select: { fileName: true, originalHash: true, storedFileId: true, vaultDocumentId: true, generatedDocumentId: true },
  });
  if (!document) throw new NotFoundError("Document not found in this envelope.");
  let fileId = document.storedFileId;
  if (!fileId && document.vaultDocumentId) {
    await requirePermission(ctx, "vault", "read");
    const vault = await scoped.document.findFirst({ where: { id: document.vaultDocumentId }, select: { fileId: true } });
    fileId = vault?.fileId ?? null;
  }
  if (!fileId && document.generatedDocumentId) {
    await requirePermission(ctx, "generation", "read");
    if (envelope.status === "DRAFT") {
      fileId = (await scoped.generatedDocument.findFirst({ where: { id: document.generatedDocumentId }, select: { pdfFileId: true } }))?.pdfFileId ?? null;
    } else {
      fileId = (await scoped.storedFile.findFirst({ where: { sha256: document.originalHash }, select: { id: true } }))?.id ?? null;
      if (!fileId) throw new NotFoundError("The PDF this envelope was sent with is no longer stored.");
    }
  }
  if (!fileId) throw new NotFoundError("The PDF for this document is not available.");
  const { bytes } = await readStoredFile(ctx, fileId);
  return { bytes, type: "application/pdf", name: document.fileName };
}
