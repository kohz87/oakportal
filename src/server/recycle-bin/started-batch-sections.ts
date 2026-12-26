import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { clauseLine } from "@/lib/templates/clause-line";
import { sectionLinks } from "@/lib/templates/clear/section-links";
import { readItemResolutions } from "@/lib/templates/resolutions/read-item-resolutions";
import { readItemArrangement } from "@/lib/templates/sections/read-item-arrangement";

// The sections, by id, that a document of a batch still to be made prints: by the version of its template it was started with, the resolutions chosen for it and the sections added to it. The template as it is now is
// counted with the templates (partialUsageCounts).
export async function startedBatchSections(ctx: Ctx): Promise<Set<string>> {
  const db = getScopedDb(ctx);
  const items = await db.documentGenerationBatchItem.findMany({ where: { batch: { deletedAt: null }, generatedDocument: { content: "" } }, select: { templateId: true, templateVersion: true, configuration: true } });
  if (items.length === 0) return new Set();
  const wanted = [...new Map(items.map(({ templateId, templateVersion }) => [templateId + "|" + templateVersion, { templateId, version: templateVersion }])).values()];
  const versions = await db.documentTemplateVersion.findMany({ where: { OR: wanted }, select: { contentJson: true, content: true } });
  const links = sectionLinks(await db.templatePartial.findMany({ select: { id: true, name: true, contentJson: true, content: true } }));
  const own = items.map(({ configuration }) => readItemResolutions(configuration)).flatMap((list) => (list ? links(null, { subject: "", sections: list.items }, "") : []));
  // Those added to one document are known by their reference names.
  const names = new Set(items.flatMap(({ configuration }) => readItemArrangement(configuration)?.added.flatMap((one) => ("library" in one ? [one.library] : [])) ?? []));
  const added = links({ type: "doc", content: [...names].map(clauseLine) }, null, "");
  return new Set([...versions.flatMap(({ contentJson, content }) => links(contentJson, null, content)), ...own, ...added]);
}
