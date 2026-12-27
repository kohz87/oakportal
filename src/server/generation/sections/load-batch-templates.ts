import type { Ctx } from "@/lib/ctx/types";
import type { DocumentPageSize } from "@/generated/prisma/client";
import { getScopedDb } from "@/lib/db/scoped";
import { collectTextBlocks } from "@/lib/templates/collect-text-blocks";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { withDefinitions } from "@/lib/templates/own-fields/with-definitions";
import { repairConverted } from "@/server/templates/convert-word/repair-converted";
import { partialMap } from "@/lib/templates/partial-map";
import type { PartialMap } from "@/lib/templates/render-types";
import type { FieldUse } from "@/lib/templates/sections/fields-by-section";
import { listSections } from "@/lib/templates/sections/list-sections";
import { joinNumberedParts } from "@/lib/templates/sections/parts/join-numbered-parts";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { loadPartials } from "../load-partials";
import { templateFieldUses } from "./template-field-uses";

export type BatchTemplate = {
  id: string;
  // As it was at that version: the document keeps it.
  name: string;
  category: string;
  version: number;
  pageSize: DocumentPageSize;
  content: string;
  contentJson: unknown;
  placeholders: unknown;
  // The resolutions it starts with, as stored (readResolutionPreset).
  resolutionPreset: unknown;
  // Every value the document may need and where; the fields inside its standard clauses too.
  uses: FieldUse[];
  sections: SectionNode[];
  // The headline of its place for resolutions, once it is the template of one document (document-template.ts).
  resolutionsUnder?: string;
};

// The templates of a batch, in the order given, each as it was at the version asked for (null means as it is now), and the standard
// clauses as they are now, without the mistakes of an old conversion and with each numbered heading and what stands under it as one section. The template's own row stands in when that version was not kept, when it is a Word template (its file is always
// the newest one), and when the version has no text to print, so that adding the text and trying again works. A template archived after
// the batch started still counts, and with evenBinned so do the sections in the recycle bin: a batch that was started finishes.
export async function loadBatchTemplates(ctx: Ctx, refs: readonly { id: string; version: number | null }[], evenBinned = false): Promise<{ templates: BatchTemplate[]; partials: PartialMap }> {
  const db = getScopedDb(ctx);
  const select = { name: true, category: true, version: true, pageSize: true, content: true, contentJson: true, placeholders: true, resolutionPreset: true } as const;
  const [rows, clauses] = await Promise.all([db.documentTemplate.findMany({ where: { id: { in: refs.map((ref) => ref.id) } }, select: { id: true, ...select } }), loadPartials(ctx, evenBinned)]);
  const older = refs.flatMap(({ id, version }) => (version !== null && rows.some((row) => row.id === id && row.version !== version) ? [{ templateId: id, version }] : []));
  const kept = older.length > 0 ? await db.documentTemplateVersion.findMany({ where: { OR: older }, select: { templateId: true, ...select } }) : [];
  const partials = partialMap(clauses);
  const read = async ({ id }: { id: string }): Promise<BatchTemplate[]> => {
    const live = rows.find((row) => row.id === id);
    if (!live) return [];
    const old = isOakDocTemplate(live.contentJson) ? undefined : kept.find((row) => row.templateId === id);
    const hasText = old && isTiptapNode(old.contentJson) && collectTextBlocks(old.contentJson).some((text) => text.trim() !== "");
    const { name, category, version, pageSize, content, contentJson: stored, placeholders: listed, resolutionPreset } = hasText ? old : live;
    const mended = await repairConverted(db, id, stored);
    const contentJson = isTiptapNode(mended) ? joinNumberedParts(mended) : mended;
    const sections = isTiptapNode(contentJson) ? listSections(contentJson) : [];
    const placeholders = isTiptapNode(contentJson) ? withDefinitions(listed, contentJson, partials) : listed;
    return [{ id, name, category, version, pageSize, content, contentJson, placeholders, resolutionPreset, uses: templateFieldUses({ category, contentJson, placeholders }, partials), sections }];
  };
  const templates = (await Promise.all(refs.map(read))).flat();
  return { templates, partials };
}
