import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import { getScopedDb } from "@/lib/db/scoped";
import { findBlanks } from "@/lib/live-doc/find-blanks";
import { emptyPeopleLists } from "@/lib/live-doc/people/empty-people-lists";
import { wordlessResolutions } from "@/lib/live-doc/wordless-resolutions";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredLive } from "../live/read-stored-live";
import { loadLiveDocument } from "../load-live-document";

/** One of the documents made together. toDo: how much is still to fill in; null when that is not known. */
export type WorkflowDocument = { id: string; title: string; status: "DRAFT" | "FINALIZED"; companyId: string; companyName: string; toDo: number | null };
// batchId: the batch whose envelope this person can make of this company's documents (makeBatchEnvelope); null when only a finalised document can be sent, by itself: an older draft, somebody
// else's batch, or one a document was taken out of.
export type DraftWorkflow = { documents: WorkflowDocument[]; batchId: string | null };

// A made document with those made with it, in the order of their batch: drafts and finalised ones. One without a batch stands alone. What is still to fill in is read from the text of the
// company on the screen, and from what was noted when they were saved for the others.
export async function loadDraftWorkflow(ctx: Ctx, documentId: string): Promise<DraftWorkflow> {
  await requirePermission(ctx, "generation", "read");
  const db = getScopedDb(ctx);
  const doc = await loadLiveDocument(ctx, documentId);
  const own = await db.documentGenerationBatchItem.findFirst({ where: { generatedDocumentId: documentId, batch: { deletedAt: null } }, orderBy: { createdAt: "desc" }, select: { batchId: true } });
  const batch = own ? await db.documentGenerationBatch.findFirst({ where: { id: own.batchId }, select: { createdById: true } }) : null;
  const items = own ? await db.documentGenerationBatchItem.findMany({ where: { batchId: own.batchId }, orderBy: [{ displayOrder: "asc" }, { id: "asc" }], select: { status: true, generatedDocumentId: true, validationDiagnostics: true } }) : [];
  const ids = own ? items.map((item) => item.generatedDocumentId) : [documentId];
  const rows = await db.generatedDocument.findMany({ where: { id: { in: ids }, deletedAt: null }, select: { id: true, title: true, status: true, companyId: true } });
  const near = rows.filter(({ companyId, status }) => companyId === doc.companyId && status === "DRAFT").map(({ id }) => id);
  const [companies, texts] = await Promise.all([
    db.company.findMany({ where: { id: { in: rows.flatMap(({ companyId }) => companyId ?? []) } }, select: { id: true, name: true } }),
    db.generatedDocument.findMany({ where: { id: { in: near } }, select: { id: true, contentJson: true, liveState: true } }),
  ]);
  const toDo = (id: string): number | null => {
    const text = texts.find((one) => one.id === id);
    const live = text ? readStoredLive(text) : null;
    if (live) return findBlanks(live).length || emptyPeopleLists(live.state).length + wordlessResolutions(live).length;
    const noted = items.find((item) => item.generatedDocumentId === id)?.validationDiagnostics;
    return (isRecord(noted) && Array.isArray(noted.missing) ? noted.missing.length : 0) || null;
  };
  const documents = ids.flatMap((id): WorkflowDocument[] => {
    const row = rows.find((one) => one.id === id);
    if (!row || (row.status !== "DRAFT" && row.status !== "FINALIZED")) return [];
    return [{ id, title: row.title, status: row.status, companyId: row.companyId ?? "", companyName: companies.find((one) => one.id === row.companyId)?.name ?? "No company", toDo: toDo(id) }];
  });
  // An envelope takes every document its batch made for the company.
  const mine = items.filter((item) => (rows.find((row) => row.id === item.generatedDocumentId)?.companyId ?? doc.companyId) === doc.companyId);
  const whole = mine.length > 0 && mine.every((item) => item.status === "GENERATED" && documents.some(({ id }) => id === item.generatedDocumentId));
  return { documents, batchId: own && whole && doc.companyId && batch?.createdById === ctx.userId ? own.batchId : null };
}
