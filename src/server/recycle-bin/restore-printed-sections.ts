import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { RecordIds } from "@/lib/templates/clear/clear-types";
import { sectionLinks } from "@/lib/templates/clear/section-links";
import { missingSectionKeys } from "@/lib/templates/gone/missing-section-keys";
import type { RestoredWith } from "@/lib/templates/gone/restored-text";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { readResolutionPreset } from "@/lib/templates/resolutions/read-resolution-preset";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { setDeletedAt } from "../templates/clear/set-deleted-at";

// Brings back, in the caller's transaction and under its locks (lockEverything), every section in the recycle bin that these templates and sections print, however deep: without them no document
// can be made. missing: what stays away, by name: removed for good, or not this person's to restore.
export async function restorePrintedSections(tx: ScopedTx, ctx: Ctx, { templateIds, sectionIds }: RecordIds): Promise<RestoredWith> {
  const all = await tx.templatePartial.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, displayName: true, contentJson: true, content: true, deletedAt: true } });
  const templates = await tx.documentTemplate.findMany({ where: { id: { in: templateIds } }, select: { contentJson: true, content: true, resolutionPreset: true } });
  const roots = [...templates, ...all.filter((one) => sectionIds.includes(one.id)).map(({ contentJson, content }) => ({ contentJson, content, resolutionPreset: null }))];
  const links = sectionLinks(all);
  const printed = new Set(roots.flatMap((one) => links(one.contentJson, one.resolutionPreset, one.content)));
  // A Word file holds the words of the sections pinned in it, so its documents are made without them.
  const needed = new Set(roots.filter((one) => !isOakDocTemplate(one.contentJson)).flatMap((one) => links(one.contentJson, one.resolutionPreset, one.content)));
  const away = all.filter((one) => printed.has(one.id) && one.deletedAt !== null);
  const may = away.length > 0 && (await hasPermission(ctx, "partials", "update"));
  const back = new Set<string>();
  for (const one of may ? away : []) {
    if ((await setDeletedAt(tx, ctx.workspaceId, "sectionIds", [one.id], one.deletedAt, null)).length === 0) continue;
    back.add(one.id);
    await writeAudit(tx, ctx, { action: "PARTIAL_RESTORED", resource: "partials", resourceId: one.id, summary: "Restored section " + (one.displayName ?? one.name) + ", which a restored record prints" });
  }
  const label = (one: (typeof all)[number]) => one.displayName ?? one.name;
  // An older section with no text of the editor is there, so it is not missing here: making a document says what is wrong with it.
  const known = new Map(all.map((one): [string, TiptapNode] => [one.name, isTiptapNode(one.contentJson) ? one.contentJson : { type: "doc" }]));
  const texts = [...roots.map((one) => one.contentJson), ...all.filter((one) => printed.has(one.id)).map((one) => one.contentJson)];
  const gone = [
    ...texts.flatMap((text) => (isTiptapNode(text) ? missingSectionKeys(text, known) : [])),
    ...templates.flatMap((one) => (readResolutionPreset(one.resolutionPreset)?.items ?? []).flatMap((item) => (item.kind === "PARTIAL" && !all.some((section) => section.id === item.partialId) ? [item.heading || "A standard resolution"] : []))),
  ];
  return { sections: away.filter((one) => back.has(one.id)).map(label), missing: [...new Set([...away.filter((one) => !back.has(one.id) && needed.has(one.id)).map(label), ...gone])] };
}
