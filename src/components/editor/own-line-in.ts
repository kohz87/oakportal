import type { Node as ProseNode } from "@tiptap/pm/model";
import { linkLines } from "./link-lines";
import type { PieceRange } from "./piece-ranges";

// Where the first line of a part of the template starts that can be typed in, or null when all its wording is the library's.
export function ownLineIn(doc: ProseNode, { from, to }: PieceRange): number | null {
  const links = linkLines(doc);
  let found: number | null = null;
  doc.nodesBetween(from, to, (node, pos) => {
    if (found !== null) return false;
    if (links.some((line) => line.from === pos)) return false;
    if (node.isTextblock) found = pos;
    return found === null;
  });
  return found;
}
