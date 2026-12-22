import { Fragment, Slice, type Node as ProseNode } from "@tiptap/pm/model";
import { OAK_SECTION } from "@/lib/templates/sections/oak-node-schemas";

// What is pasted into a live document arrives as text: the frame of a section it came in is taken off, because the document's sections are set.
export function flattenPastedSections(slice: Slice): Slice {
  const isSection = (node: ProseNode | null) => node?.type.name === OAK_SECTION;
  const { content, openStart, openEnd } = slice;
  if (!isSection(content.firstChild) && !isSection(content.lastChild)) return slice;
  const blocks: ProseNode[] = [];
  content.forEach((node) => (isSection(node) ? node.forEach((child) => void blocks.push(child)) : void blocks.push(node)));
  return new Slice(Fragment.from(blocks), isSection(content.firstChild) ? Math.max(0, openStart - 1) : openStart, isSection(content.lastChild) ? Math.max(0, openEnd - 1) : openEnd);
}
