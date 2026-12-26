import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { listSections } from "@/lib/templates/sections/list-sections";
import { sectionLabel } from "@/lib/templates/sections/section-label";

// What sections that are not in a template any more were called, by id, from the versions that are kept of it: the last name each had. One no version holds is not here.
export async function goneSectionNames(ctx: Ctx, templateId: string, ids: readonly string[]): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  if (ids.length === 0) return names;
  const versions = await getScopedDb(ctx).documentTemplateVersion.findMany({ where: { templateId }, orderBy: { version: "desc" }, take: 50, select: { contentJson: true } });
  for (const { contentJson } of versions) {
    if (!isTiptapNode(contentJson)) continue;
    for (const { attrs } of listSections(contentJson)) if (ids.includes(attrs.id) && !names.has(attrs.id)) names.set(attrs.id, sectionLabel(attrs.title));
  }
  return names;
}
