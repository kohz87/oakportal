import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { htmlAsSection } from "@/lib/templates/own-sections/html-as-section";
import { turnIntoSections } from "@/lib/templates/own-sections/turn-into-sections";
import { turnNotes } from "@/lib/templates/own-sections/turn-notes";
import { hasResolutionSlot } from "@/lib/templates/resolutions/has-resolution-slot";
import { readResolutionPreset } from "@/lib/templates/resolutions/read-resolution-preset";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { loadResolutionClauses } from "@/server/generation/resolutions/load-resolution-clauses";
import { repairConverted } from "./convert-word/repair-converted";
import { loadPartialMap } from "./load-partial-map";

// notes: what the page says about it, none when nothing was turned (turn-notes.ts). kept: the HTML of a text the editor can't hold as it is; doc is empty then, and nothing may be saved over it.
export type TemplateAsSections = { doc: TiptapNode; placeholders: unknown[]; notes: string[]; kept: string | null };

// A template as its page and its preview show it: the resolutions it was set to start with, text outside its sections, and text from before the editor are sections of its list. Nothing is written; a
// save of the page stores it (update-template.ts). placeholders: what is known about the questions that came with those resolutions.
// The mistakes of an old conversion are put right first (repair-old-conversion.ts): it knows a resolution by the place it stands in, which is gone once it is a section of the template.
export async function templateAsSections(ctx: Ctx, template: { id: string; contentJson: unknown; content: string; resolutionPreset: unknown }): Promise<TemplateAsSections> {
  const contentJson = await repairConverted(getScopedDb(ctx), template.id, template.contentJson);
  const wasHtml = !isTiptapNode(contentJson) && !isBlankHtml(template.content);
  const stored: TiptapNode | null = isTiptapNode(contentJson) ? contentJson : wasHtml ? htmlAsSection(template.content) : EMPTY_TEMPLATE_DOC;
  if (!stored) return { doc: EMPTY_TEMPLATE_DOC, placeholders: [], notes: [], kept: template.content };
  const list = hasResolutionSlot(stored) ? readResolutionPreset(template.resolutionPreset) : null;
  const clauses = await loadResolutionClauses(ctx, list?.items.flatMap((item) => (item.kind === "PARTIAL" ? [item.partialId] : [])) ?? []);
  const { doc, placeholders } = turnIntoSections(stored, list, clauses);
  const library = doc === stored && !wasHtml ? new Map<string, TiptapNode>() : await loadPartialMap(ctx, templatePartialKeys(doc));
  return { doc, placeholders, notes: turnNotes({ stored, made: doc, list, clauses, library, wasHtml }), kept: null };
}
