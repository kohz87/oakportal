import type { SheetCut } from "@/lib/templates/sheets/sheet-types";
import { findLetter } from "./find-letter";

export const CUT = "data-oak-cut";

export type OwnCut = { name: string; box: () => Element | null; cut: SheetCut };

// Lets a long word break inside a block the editor draws by itself, as one piece, where the PDF breaks it. The same as place-cuts.ts does with the editor's own text.
export function putOwnCut({ name, box: find, cut }: OwnCut): void {
  const box = find();
  if (!box || "bare" in cut || "cell" in cut) return;
  const first = findLetter(box, "width" in cut ? 0 : cut.from);
  if ("width" in cut) {
    const table = first && ("text" in first ? first.text.parentElement! : first.element).closest("table");
    if (!table || !box.contains(table)) return;
    table.style.width = cut.width;
    return table.setAttribute(CUT, name);
  }
  const last = findLetter(box, cut.to - 1);
  if (!first || !last || !("text" in first) || !("text" in last)) return;
  const range = document.createRange();
  range.setStart(first.text, first.offset);
  range.setEnd(last.text, last.offset + 1);
  // Letters that look different stand in several texts: a line may end after the last of them only.
  const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walk.nextNode()) if (range.intersectsNode(walk.currentNode)) texts.push(walk.currentNode as Text);
  const { text: from, offset: start } = first;
  const { text: to, offset: end } = last;
  for (const text of texts) {
    if (text === to) text.splitText(end + 1);
    const part = text === from && start > 0 ? text.splitText(start) : text;
    if (part.data === "") continue;
    const piece = document.createElement("span");
    piece.setAttribute(CUT, name);
    piece.className = (cut.inside ? "oak-piece-in" : "") + (cut.end && text === to ? " oak-piece" : "");
    part.replaceWith(piece);
    piece.append(part);
  }
}
