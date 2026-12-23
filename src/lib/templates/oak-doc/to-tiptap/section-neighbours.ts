import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import type { Converter, WordFormat } from "./convert-types";

// More than one where a section beside it comes and goes or is repeated; undefined for something else than a paragraph, such as a table, or nothing.
type Neighbours = readonly (WordFormat | undefined)[];

// The first and last paragraph of each part of the new template's top level, a part being a section or a block between two of them, and the paragraphs that can stand right before and right after it: those of the next
// part that prints, and of each that may be left out before it. A repeated section can stand beside itself.
export function sectionNeighbours(cx: Converter, parts: readonly TiptapNode[]): { first: WordFormat | undefined; last: WordFormat | undefined; before: Neighbours; after: Neighbours }[] {
  // The first or last paragraph of a part; undefined when something else stands there.
  const edge = (node: TiptapNode, side: 0 | -1): TiptapNode => {
    const child = ["oakSection", "bulletList", "orderedList", "listItem"].includes(node.type) ? node.content?.at(side) : undefined;
    return child ? edge(child, side) : node;
  };
  const always = (node: TiptapNode) => !isSectionNode(node) || (node.attrs.use === "required" && !node.attrs.repeat);
  const reach = (from: number, step: 1 | -1): Neighbours => {
    const side = step === 1 ? 0 : -1;
    const own = parts[from]!;
    const again = isSectionNode(own) && own.attrs.repeat ? [cx.formats.get(edge(own, side))] : [];
    const found = [];
    for (let at = from + step; at >= 0 && at < parts.length; at += step) {
      found.push(cx.formats.get(edge(parts[at]!, side)));
      if (always(parts[at]!)) return [...found, ...again];
    }
    return [...found, undefined, ...again];
  };
  return parts.map((part, index) => ({ first: cx.formats.get(edge(part, 0)), last: cx.formats.get(edge(part, -1)), before: reach(index, -1), after: reach(index, 1) }));
}
