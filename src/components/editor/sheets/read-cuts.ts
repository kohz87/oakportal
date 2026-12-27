import { PLACE_PROPERTY } from "@/lib/templates/sheets/place-property";
import type { SheetCut } from "@/lib/templates/sheets/sheet-types";
import { printedLetters } from "./printed-letters";

const PLACED = "[style*='" + PLACE_PROPERTY + "']";

// What breakLongWords changed in the printed copy, by the letters of the editor's blocks: each piece of a long word a line may end after (inside: or in the middle of), and each table it made narrower. And the words that stand in no paragraph (wrap-loose-lines.ts).
export function readCuts(main: HTMLElement, { words, tables }: { words: readonly HTMLElement[]; tables: readonly HTMLElement[] }, ownNumbers: boolean): SheetCut[] {
  const placeOf = (block: HTMLElement) => Number(block.style.getPropertyValue(PLACE_PROPERTY));
  const cuts: SheetCut[] = [];
  const pieces = new Map<Node, { inside: boolean; end: boolean }>();
  for (const word of words) {
    const all = [...word.querySelectorAll<HTMLElement>("span")];
    all.forEach((piece, index) => pieces.set(piece.firstChild!, { inside: piece.style.overflowWrap === "anywhere", end: index < all.length - 1 }));
  }
  // The blocks of one place count on from each other, as in read-breaks.ts.
  const read = new Map<number, number>();
  if (pieces.size > 0)
    for (const block of main.querySelectorAll<HTMLElement>(PLACED)) {
      const at = placeOf(block);
      const before = read.get(at) ?? 0;
      const letters = printedLetters(block, ownNumbers);
      read.set(at, before + letters.length);
      for (let from = 0; from < letters.length; ) {
        let to = from + 1;
        while (to < letters.length && letters[to]!.node === letters[from]!.node) to++;
        const piece = pieces.get(letters[from]!.node);
        if (piece) cuts.push({ at, from: before + from, to: before + to, ...piece });
        from = to;
      }
    }
  for (const table of tables) {
    const block = table.querySelector<HTMLElement>(PLACED);
    if (block) cuts.push({ at: placeOf(block), width: table.style.width });
  }
  for (const block of main.querySelectorAll<HTMLElement>("[data-loose]")) cuts.push({ at: placeOf(block), bare: true });
  return cuts;
}
