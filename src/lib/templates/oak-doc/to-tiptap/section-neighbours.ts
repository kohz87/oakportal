import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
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
  const listOf = (node: TiptapNode | undefined) => (node && isSectionNode(node) ? repeatListTag(node.attrs) : null);
  // The sections that can print beside this one in the next turn of a list: sections of one list that stand together print person by person, so the last of them meets the first of the next person.
  const turns = (from: number, step: 1 | -1): TiptapNode[] => {
    const list = listOf(parts[from]);
    if (list === null) return [];
    let end = from;
    while (listOf(parts[end + step]) === list) end += step;
    // A section between this one and the end of the turn that prints for everybody keeps them apart.
    if (Array.from({ length: Math.abs(end - from) }, (_, index) => parts[from + step * (index + 1)]!).some((one) => isSectionNode(one) && one.attrs.rule === null)) return [];
    const found: TiptapNode[] = [];
    let start = from;
    while (listOf(parts[start - step]) === list) start -= step;
    for (let at = start; listOf(parts[at]) === list; at += step) {
      found.push(parts[at]!);
      if (isSectionNode(parts[at]!) && (parts[at]!.attrs as { rule: unknown }).rule === null) break;
    }
    return found;
  };
  const reach = (from: number, step: 1 | -1): Neighbours => {
    const side = step === 1 ? 0 : -1;
    const again = turns(from, step).map((one) => cx.formats.get(edge(one, side)));
    const found = [];
    for (let at = from + step; at >= 0 && at < parts.length; at += step) {
      found.push(cx.formats.get(edge(parts[at]!, side)));
      if (always(parts[at]!)) return [...found, ...again];
    }
    return [...found, undefined, ...again];
  };
  return parts.map((part, index) => ({ first: cx.formats.get(edge(part, 0)), last: cx.formats.get(edge(part, -1)), before: reach(index, -1), after: reach(index, 1) }));
}
