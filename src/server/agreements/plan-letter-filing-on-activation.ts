import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { readStoredFile } from "@/lib/storage/read-file";
import { loadLiveDocument } from "@/server/generation/load-live-document";
import { loadSharePointConnector } from "@/server/sharepoint/load-sharepoint-connector";
import { planGeneratedDocumentFiling } from "@/server/sharepoint/filing/plan-generated-document-filing";

// A letter that was finalised only to go for signing (so nothing was queued) and is then activated by hand, for example signed on paper after its envelope was
// voided, would never be filed. This plans the filing of that finalised letter, or returns null when SharePoint is off, the letter is not finalised, an envelope
// holding it was completed (its signed copy is filed instead), it already has a filing for its current version, or SharePoint has nowhere to file it. Never
// throws, and the caller queues the row only after the activation has committed (logged if that fails), so SharePoint can never stop an agreement from being activated.
export async function planLetterFilingOnActivation(ctx: Ctx, documentId: string): Promise<Prisma.EsigningSharePointFilingCreateManyInput | null> {
  try {
    if (!(await loadSharePointConnector(ctx))) return null;
    const doc = await loadLiveDocument(ctx, documentId);
    if (doc.status !== "FINALIZED" || !doc.pdfFileId) return null;
    const db = getScopedDb(ctx);
    const signed = await db.esigningEnvelopeDocument.findFirst({ where: { generatedDocumentId: doc.id, envelope: { status: "COMPLETED", deletedAt: null } }, select: { id: true } });
    if (signed) return null;
    const existing = await db.esigningSharePointFiling.findFirst({ where: { generatedDocumentId: doc.id, generatedRevision: doc.revision }, select: { id: true } });
    if (existing) return null;
    const { bytes } = await readStoredFile(ctx, doc.pdfFileId);
    return await planGeneratedDocumentFiling(
      ctx,
      { id: doc.id, revision: doc.revision, companyId: doc.companyId, title: doc.title, pdfFileId: doc.pdfFileId, routeSnapshot: doc.sharePointRelativeFolderPathSnapshot, templateId: doc.templateId, templateVersion: doc.templateVersion },
      bytes,
      new Date(),
    );
  } catch (err) {
    logUnexpectedError("Planning the SharePoint filing of an activated letter failed", err);
    return null;
  }
}
