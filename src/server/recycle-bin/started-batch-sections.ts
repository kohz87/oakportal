import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { sectionLinks } from "@/lib/templates/clear/section-links";
import { readItemResolutions } from "@/lib/templates/resolutions/read-item-resolutions";

// The sections, by id, that a document of a batch still to be made prints: by the version of its template it was started with, and the resolutions chosen for it. The template as it is now is
// counted with the templates (partialUsageCounts).
export async function startedBatchSections(ctx: Ctx): Promise<Set<string>> {
  const db = getScopedDb(ctx);
  const items = await db.documentGenerationBatchItem.findMany({ where: { batch: { deletedAt: null }, generatedDocument: { content: "" } }, select: { templateId: true, templateVersion: true, configuration: true } });
  if (items.length === 0) return new Set();
  const wanted = [...new Map(items.map(({ templateId, templateVersion }) => [templateId + "|" + templateVersion, { templateId, version: templateVersion }])).values()];
  const versions = await db.documentTemplateVersion.findMany({ where: { OR: wanted }, select: { contentJson: true, content: true } });
  const links = sectionLinks(await db.templatePartial.findMany({ select: { id: true, name: true, contentJson: true, content: true } }));
  const own = items.map(({ configuration }) => readItemResolutions(configuration)).flatMap((list) => (list ? links(null, { subject: "", sections: list.items }, "") : []));
  return new Set([...versions.flatMap(({ contentJson, content }) => links(contentJson, null, content)), ...own]);
}
