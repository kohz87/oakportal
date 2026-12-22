import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import type { PartialMap } from "@/lib/templates/render-types";
import { applySections } from "./apply-sections";
import { listPrintedBlocks } from "./list-printed-blocks";
import { listSections } from "./list-sections";

// The template text one document prints, tokens as written, to find which ID numbers it needs: the sections that are on and the standard
// clauses they reach. The stored HTML holds every section, so it counts only for a template without sections.
export function printedTemplateText(template: { content: string; contentJson: unknown }, decisions: readonly { id: string; on: boolean }[], partials: PartialMap): string {
  const doc = isTiptapNode(template.contentJson) ? template.contentJson : null;
  const nodes = doc ? listPrintedBlocks(applySections(doc, decisions).content ?? [], partials).map((block) => block.node) : [];
  return (doc && listSections(doc).length > 0 ? "" : template.content + "\n") + JSON.stringify(nodes);
}
