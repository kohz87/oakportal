import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";

// One company's documents of a batch this person started, in the order of the batch. All of them must have been made: an envelope never goes out with one missing.
export async function loadBatchCompany(ctx: Ctx, batchId: string, companyId: string) {
  const db = getScopedDb(ctx);
  const batch = await db.documentGenerationBatch.findFirst({ where: { id: batchId, createdById: ctx.userId ?? "" }, select: { id: true } });
  if (!batch) throw new NotFoundError("These drafts were not found.");
  const items = await db.documentGenerationBatchItem.findMany({ where: { batchId, generatedDocument: { companyId } }, select: { status: true, generatedDocumentId: true }, orderBy: [{ displayOrder: "asc" }, { id: "asc" }] });
  const rows = await db.generatedDocument.findMany({ where: { id: { in: items.flatMap((item) => item.generatedDocumentId ?? []) }, deletedAt: null }, select: { id: true, title: true, status: true, revision: true, pdfFileId: true, signAnchors: true, contentJson: true, liveState: true } });
  if (items.length === 0) throw new NotFoundError("These drafts were not found.");
  const company = await db.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { name: true } });
  if (!company) throw new NotFoundError("This company was not found.");
  const documents = items.flatMap((item) => (item.status === "GENERATED" ? (rows.find((row) => row.id === item.generatedDocumentId) ?? []) : []));
  if (documents.length !== items.length) throw new ConflictError("Not every document of this company could be made, so nothing was sent.");
  return { companyName: company.name, documents };
}
