import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { batchItemRefSchema } from "../schemas";
import { findMissingSections } from "./find-missing-sections";
import { loadBatchTemplates, type BatchTemplate } from "./load-batch-templates";
import { readItemSections } from "./read-item-sections";

// The version a template has now, when a document of a batch can be made from it and not from the text the batch was started with, because that text prints a section that is missing or can't print where it stands.
// Null when the document was made, when nothing newer is there, or when that would be refused too.
export async function newerTemplateHelps(ctx: Ctx, input: { batchId: string; itemId: string }): Promise<number | null> {
  const { batchId, itemId } = parseOrThrow(batchItemRefSchema, input);
  await requirePermission(ctx, "generation", "update");
  const db = getScopedDb(ctx);
  const item = await db.documentGenerationBatchItem.findFirst({ where: { id: itemId, batchId, status: { not: "GENERATED" } }, select: { templateId: true, templateVersion: true, configuration: true } });
  const template = item && (await db.documentTemplate.findFirst({ where: { id: item.templateId, deletedAt: null, isActive: true }, select: { version: true } }));
  if (!item || !template || template.version === item.templateVersion) return null;
  const stops = async (version: number | null, evenBinned: boolean) => {
    const { templates, partials } = await loadBatchTemplates(ctx, [{ id: item.templateId, version }], evenBinned);
    const read = (one: BatchTemplate) => findMissingSections(ctx, one.contentJson, partials, readItemSections(item.configuration));
    return (await Promise.all(templates.map(read))).flat().length > 0;
  };
  return (await stops(item.templateVersion, true)) && !(await stops(null, false)) ? template.version : null;
}
