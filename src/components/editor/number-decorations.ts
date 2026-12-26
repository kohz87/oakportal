import type { Node as ProseNode } from "@tiptap/pm/model";
import { listPieces } from "@/lib/templates/sections/list-pieces";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { drawNumbers, type EditorNumbers } from "./draw-numbers";

const seen = new WeakMap<ProseNode, EditorNumbers>();

// The numbers the editor draws beside the text: drawn by the stylesheet, so nobody can type in them, and never stored. Every section counts here, on or
// off, and a shared clause counts as its one line. Worked out once for each state of the text, not at each move of the cursor.
export function numberDecorations(doc: ProseNode): EditorNumbers {
  const known = seen.get(doc);
  if (known) return known;
  const json = doc.toJSON() as TiptapNode;
  const found = drawNumbers(doc, json, listPieces(json).map(({ section, blocks }) => ({ id: section?.attrs.id ?? null, numbered: section?.attrs.numbered === true, numberStop: section?.attrs.numberStop, blocks })));
  seen.set(doc, found);
  return found;
}
