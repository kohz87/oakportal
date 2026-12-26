import type { Node as ProseNode } from "@tiptap/pm/model";
import { Decoration } from "@tiptap/pm/view";
import { numberDocument } from "@/lib/templates/numbering/number-document";
import type { DocumentNumbers, NumberedPart } from "@/lib/templates/numbering/numbering-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// marks: the number of each block of the parts, by the block itself.
export type EditorNumbers = { decorations: Decoration[]; sections: ReadonlyMap<string, string>; marks: DocumentNumbers["marks"]; clauseLists: DocumentNumbers["clauseLists"] };

// The numbers of a text beside its paragraphs, as they print. json is doc.toJSON(), and the parts hold its very nodes.
export function drawNumbers(doc: ProseNode, json: TiptapNode, parts: readonly NumberedPart[]): EditorNumbers {
  const numbers = numberDocument(parts);
  // The JSON holds the same nodes in the same order as the editor's own document, so walking both in step gives each node its position.
  const nodes: TiptapNode[] = [];
  const collect = (node: TiptapNode) => node.content?.forEach((child) => (nodes.push(child), collect(child)));
  collect(json);
  const decorations: Decoration[] = [];
  let at = 0;
  doc.descendants((node, pos) => {
    const same = nodes[at++]!;
    const label = numbers.marks.get(same)?.label;
    if (label) decorations.push(Decoration.node(pos, pos + node.nodeSize, { class: "tpl-num", "data-number": label }));
    else if (same.type === "orderedList" && numbers.clauseLists.has(same)) decorations.push(Decoration.node(pos, pos + node.nodeSize, { class: "tpl-clauses" }));
  });
  return { decorations, ...numbers };
}
