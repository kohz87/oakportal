import type { Node as ProseNode } from "@tiptap/pm/model";
import { pieceRows } from "./piece-rows";

// The row of the list a section belongs to, by id: its own, or that of the heading it stands under. Null when it is not there.
export function rowOfPiece(doc: ProseNode, id: string): string | null {
  return pieceRows(doc).find((row) => row.some(({ attrs }) => attrs.id === id))?.[0].attrs.id ?? null;
}
