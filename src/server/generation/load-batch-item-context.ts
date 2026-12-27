import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { EFFECTIVE_DATE_KEY } from "@/lib/templates/agreement/is-signing-words";
import { noResolutionPlaceText } from "@/lib/templates/resolutions/no-resolution-place-text";
import { readItemResolutions } from "@/lib/templates/resolutions/read-item-resolutions";
import { readItemArrangement } from "@/lib/templates/sections/read-item-arrangement";
import { readItemAgreement } from "./agreement/read-item-agreement";
import { withChosenAgreement } from "./agreement/with-chosen-agreement";
import { documentTemplate } from "./resolutions/document-template";
import { readOwnValues } from "./read-own-values";
import { loadBatchTemplates } from "./sections/load-batch-templates";
import { readItemSections } from "./sections/read-item-sections";

// One batch item with its batch and generated document, and every template of the batch as it was when the batch started (template is the
// item's own), with its sections. A batch that was started finishes: templates and sections that went to the recycle bin since still count. A document that was made already is made again only with
// sections that are there now, as a new one is. The document must have a company.
export async function loadBatchItemContext(ctx: Ctx, batchId: string, itemId: string) {
  const db = getScopedDb(ctx);
  const item = await db.documentGenerationBatchItem.findFirst({ where: { id: itemId, batchId } });
  if (!item) throw new NotFoundError("Batch item not found.");
  const [batch, document, siblings] = await Promise.all([
    db.documentGenerationBatch.findFirst({ where: { id: batchId, deletedAt: null } }),
    db.generatedDocument.findFirst({ where: { id: item.generatedDocumentId, deletedAt: null } }),
    db.documentGenerationBatchItem.findMany({ where: { batchId }, orderBy: { displayOrder: "asc" }, select: { templateId: true, templateVersion: true, generatedDocumentId: true, configuration: true } }),
  ]);
  if (!batch) throw new NotFoundError("Batch not found.");
  if (!document) throw new NotFoundError("This document is no longer available.");
  if (!document.companyId) throw new ValidationError("This document has no company to take its data from.");
  const refs = new Map(siblings.map((row) => [row.templateId, { id: row.templateId, version: row.templateVersion }]));
  const evenBinned = document.content === "";
  const { templates, partials } = await loadBatchTemplates(ctx, [...refs.values()], evenBinned);
  if (!templates.some((row) => row.id === item.templateId)) throw new NotFoundError("This document is no longer available.");
  const shared = (batch.masterFieldValues ?? {}) as Record<string, string>;
  // Each document of the company has a template of its own, with its resolutions in it, and all of them say what kind of value a question holds.
  const mates = await db.generatedDocument.findMany({ where: { id: { in: siblings.map((row) => row.generatedDocumentId) }, companyId: document.companyId }, select: { id: true } });
  const sources = await Promise.all(siblings.flatMap((row) => {
    const template = templates.find((one) => one.id === row.templateId);
    if (!template || !(row.generatedDocumentId === document.id || mates.some((mate) => mate.id === row.generatedDocumentId))) return [];
    const own = readItemResolutions(row.configuration) ?? undefined;
    // Only what this document itself prints can stop it.
    const tell = row.generatedDocumentId === document.id ? undefined : () => undefined;
    return [documentTemplate(ctx, { template, own, sections: readItemArrangement(row.configuration), ticks: readItemSections(row.configuration), master: { ...shared, ...readOwnValues(row.configuration) }, preset: null, partials, evenBinned }, tell).then((made) => ({ id: row.generatedDocumentId, ...made }))];
  }));
  const mine = sources.find((one) => one.id === document.id)!;
  // The text of its template may not be the one it was started with (load-batch-templates.ts).
  if (mine.list === null && readItemResolutions(item.configuration)) throw new ValidationError(noResolutionPlaceText(mine.template.name));
  // An engagement letter has its agreement's values in its batch; what became of the agreement since (its day of activation) is read from it.
  const letterOf = await db.serviceAgreement.findFirst({ where: { generatedDocumentId: document.id }, select: { id: true } });
  // The effective date in its batch is a copy of the agreement's, which nobody typed.
  const typed = letterOf ? { ...mine.master, [EFFECTIVE_DATE_KEY]: readOwnValues(item.configuration)[EFFECTIVE_DATE_KEY] ?? "" } : mine.master;
  // master: the shared values, with those a person typed for this document only and those of the agreement chosen for it.
  return { master: await withChosenAgreement(ctx, typed, letterOf?.id ?? readItemAgreement(item.configuration)), item, template: mine.template, templates: sources.map((one) => one.template), partials: new Map(sources.flatMap((one) => [...one.partials])), document: { ...document, companyId: document.companyId } };
}

