import type { Ctx } from "@/lib/ctx/types";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { turnIntoSections } from "@/lib/templates/own-sections/turn-into-sections";
import { hasResolutionSlot } from "@/lib/templates/resolutions/has-resolution-slot";
import { readResolutionPreset } from "@/lib/templates/resolutions/read-resolution-preset";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { loadResolutionClauses } from "@/server/generation/resolutions/load-resolution-clauses";

// A template as its page and its preview show it: the resolutions it was set to start with, and text outside its sections, are sections of its list. Nothing is written; a save of the page
// stores it (update-template.ts). placeholders: what is known about the questions that came with those resolutions.
export async function templateAsSections(ctx: Ctx, template: { contentJson: unknown; resolutionPreset: unknown }): Promise<{ doc: TiptapNode; placeholders: unknown[] }> {
  const doc: TiptapNode = isTiptapNode(template.contentJson) ? template.contentJson : EMPTY_TEMPLATE_DOC;
  const list = hasResolutionSlot(doc) ? readResolutionPreset(template.resolutionPreset) : null;
  const clauses = await loadResolutionClauses(ctx, list?.items.flatMap((item) => (item.kind === "PARTIAL" ? [item.partialId] : [])) ?? []);
  return turnIntoSections(doc, list, clauses);
}
