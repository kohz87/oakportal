import type { Node as ProseNode } from "@tiptap/pm/model";
import { Decoration } from "@tiptap/pm/view";
import { numberDocument } from "@/lib/templates/numbering/number-document";
import { listPieces } from "@/lib/templates/sections/list-pieces";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

export type EditorNumbers = { decorations: Decoration[]; sections: ReadonlyMap<string, string> };

const seen = new WeakMap<ProseNode, EditorNumbers>();

// The numbers the editor draws beside the text: drawn by the stylesheet, so nobody can type in them, and never stored. Every section counts here, on or
// off, and a shared clause counts as its one line. Worked out once for each state of the text, not at each move of the cursor.
export function numberDecorations(doc: ProseNode): EditorNumbers {
  const known = seen.get(doc);
  if (known) return known;
  const json = doc.toJSON() as TiptapNode;
  const numbers = numberDocument(listPieces(json).map(({ section, blocks }) => ({ id: section?.attrs.id ?? null, numbered: section?.attrs.numbered === true, numberStop: section?.attrs.numberStop, blocks })));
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
  const found = { decorations, sections: numbers.sections };
  seen.set(doc, found);
  return found;
}
