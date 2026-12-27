import { PLACE_PROPERTY } from "@/lib/templates/sheets/place-property";
import type { SheetCut } from "@/lib/templates/sheets/sheet-types";

// How wide each cell of the printed copy is, and its table, once the text is laid out as wide as the page: for the tables the editor holds in pieces (look.cut).
export function readCells(main: HTMLElement): SheetCut[] {
  // Not rounded: words that just fit would else go to the next line. A cell that goes over a page is in more than one box.
  const widthOf = (box: Element) => (box.getClientRects()[0] ?? box.getBoundingClientRect()).width;
  return Array.from(main.querySelectorAll("td,th")).flatMap((cell) => {
    const block = cell.querySelector<HTMLElement>("[style*='" + PLACE_PROPERTY + "']");
    return block?.closest("td,th") === cell ? [{ at: Number(block.style.getPropertyValue(PLACE_PROPERTY)), cell: widthOf(cell), wide: widthOf(cell.closest("table")!) }] : [];
  });
}
