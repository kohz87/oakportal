import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { discardStoredFile } from "@/server/vault/discard-stored-file";
import { loadLiveDocument } from "./load-live-document";
import { makeStoredPdf } from "./make-stored-pdf";
import { storedSignAnchors } from "./stored-sign-anchors";

// Makes sure a finalised generated document has a stored PDF before it is added to an envelope, so its fingerprint never changes.
// A filed vault copy is copied to a file of our own; otherwise the document is printed. Agents store nothing.
export async function ensureGeneratedPdf(ctx: Ctx, documentId: string): Promise<void> {
  if (ctx.actor !== "person") return;
  await requirePermission(ctx, "generation", "read");
  const doc = await loadLiveDocument(ctx, documentId);
  if (doc.status !== "FINALIZED" || doc.pdfFileId) return;

  const made = await makeStoredPdf(ctx, doc);
  let stored = false;
  try {
    stored = await getScopedDb(ctx).$transaction(async (tx) => {
      const result = await tx.generatedDocument.updateMany({
        where: { id: doc.id, status: "FINALIZED", pdfFileId: null, revision: doc.revision },
        data: { pdfFileId: made.id, signAnchors: storedSignAnchors(made.id, made.signAnchors) },
      });
      if (result.count !== 1) return false;
      await writeAudit(tx, ctx, {
        action: "GENERATED_PDF_STORED",
        resource: "generation",
        resourceId: doc.id,
        summary: "Stored the PDF of " + doc.title + " for signing",
      });
      return true;
    });
  } catch (err) {
    await discardStoredFile(ctx, made);
    throw err;
  }
  // Another writer stored a PDF first; the file made here is removed and that one is read next.
  if (!stored) await discardStoredFile(ctx, made);
}
