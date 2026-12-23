import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { readOwnValues } from "./read-own-values";
import { loadBatchTemplates } from "./sections/load-batch-templates";

// One batch item with its batch and generated document, and every template of the batch as it was when the batch started (template is the
// item's own), with the standard clauses. The document must have a company.
export async function loadBatchItemContext(ctx: Ctx, batchId: string, itemId: string) {
  const db = getScopedDb(ctx);
  const item = await db.documentGenerationBatchItem.findFirst({ where: { id: itemId, batchId } });
  if (!item) throw new NotFoundError("Batch item not found.");
  const [batch, live, document, siblings] = await Promise.all([
    db.documentGenerationBatch.findFirst({ where: { id: batchId, deletedAt: null } }),
    db.documentTemplate.findFirst({ where: { id: item.templateId, deletedAt: null }, select: { id: true } }),
    db.generatedDocument.findFirst({ where: { id: item.generatedDocumentId, deletedAt: null } }),
    db.documentGenerationBatchItem.findMany({ where: { batchId }, orderBy: { displayOrder: "asc" }, select: { templateId: true, templateVersion: true } }),
  ]);
  if (!batch) throw new NotFoundError("Batch not found.");
  if (!live || !document) throw new NotFoundError("This document is no longer available.");
  if (!document.companyId) throw new ValidationError("This document has no company to take its data from.");
  const refs = new Map(siblings.map((row) => [row.templateId, { id: row.templateId, version: row.templateVersion }]));
  const { templates, partials } = await loadBatchTemplates(ctx, [...refs.values()]);
  const template = templates.find((row) => row.id === item.templateId);
  if (!template) throw new NotFoundError("This document is no longer available.");
  // The shared values, with those a person typed for this document only.
  const master = { ...((batch.masterFieldValues ?? {}) as Record<string, string>), ...readOwnValues(item.configuration) };
  return { master, item, template, templates, partials, document: { ...document, companyId: document.companyId } };
}

