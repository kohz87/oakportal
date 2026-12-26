import type { Node as ProseNode } from "@tiptap/pm/model";
import { PARTIAL_LINE } from "@/lib/templates/placeholder-token";
import { OAK_SECTION } from "@/lib/templates/sections/oak-section-name";

export type LinkLine = { name: string; from: number; to: number; node: ProseNode };

// The lines that stand for the wording of a section of the library ({{> name}}), at the top of the text or of a section. One inside a list or a table is only shown as its code.
export function linkLines(doc: ProseNode): LinkLine[] {
  const found: LinkLine[] = [];
  const look = (node: ProseNode, from: number) => {
    const name = node.type.name === "paragraph" ? PARTIAL_LINE.exec(node.textContent.trim())?.[1] : undefined;
    if (name !== undefined) found.push({ name, from, to: from + node.nodeSize, node });
  };
  doc.forEach((node, offset) => (node.type.name === OAK_SECTION ? node.forEach((child, inside) => look(child, offset + 1 + inside)) : look(node, offset)));
  return found;
}
