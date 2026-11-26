import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";

// One batch item with its batch, template and generated document. The document must have a company.
export async function loadBatchItemContext(ctx: Ctx, batchId: string, itemId: string) {
  const db = getScopedDb(ctx);
  const item = await db.documentGenerationBatchItem.findFirst({ where: { id: itemId, batchId } });
  if (!item) throw new NotFoundError("Batch item not found.");
  const [batch, template, document] = await Promise.all([
    db.documentGenerationBatch.findFirst({ where: { id: batchId, deletedAt: null } }),
    db.documentTemplate.findFirst({ where: { id: item.templateId, deletedAt: null } }),
    db.generatedDocument.findFirst({ where: { id: item.generatedDocumentId, deletedAt: null } }),
  ]);
  if (!batch) throw new NotFoundError("Batch not found.");
  if (!template || !document) throw new NotFoundError("This document is no longer available.");
  if (!document.companyId) throw new ValidationError("This document has no company to take its data from.");
  return { batch, item, template, document: { ...document, companyId: document.companyId } };
}

