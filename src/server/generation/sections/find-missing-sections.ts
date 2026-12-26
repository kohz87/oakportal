import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { missingSectionKeys } from "@/lib/templates/gone/missing-section-keys";
import type { MissingSection } from "@/lib/templates/gone/missing-sections-text";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import type { PartialMap } from "@/lib/templates/render-types";

// The sections a document of this template would print a notice for instead of their words, by the name people know, with why. partials: the sections it is made with. None for a Word template, or
// one with stored HTML only: those print no sections.
export async function findMissingSections(ctx: Ctx, contentJson: unknown, partials: PartialMap): Promise<MissingSection[]> {
  if (isOakDocTemplate(contentJson) || !isTiptapNode(contentJson)) return [];
  const keys = missingSectionKeys(contentJson, partials);
  if (keys.length === 0) return [];
  const rows = await getScopedDb(ctx).templatePartial.findMany({ where: { name: { in: keys } }, select: { name: true, displayName: true, contentJson: true, deletedAt: true } });
  return keys.map((key) => {
    const row = rows.find((one) => one.name === key);
    return row ? { name: row.displayName ?? row.name, why: row.deletedAt ? "bin" : isOakDocTemplate(row.contentJson) ? "word" : "text" } : { name: key, why: "gone" };
  });
}
