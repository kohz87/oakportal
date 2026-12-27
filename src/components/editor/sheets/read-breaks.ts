import { PLACE_PROPERTY } from "@/lib/templates/sheets/place-property";
import type { SheetBreak } from "@/lib/templates/sheets/sheet-types";
import { printedLetters } from "./printed-letters";
import { readWholeWidth } from "./read-whole-width";

const BLOCKS = "p,h1,h2,h3,h4,ul,ol,table,div,blockquote,pre,hr";

type Reading = { left: number; top: number; step: number; ownNumbers: boolean };

// Where each page starts in the text the ruler laid out in columns, one for each page (sheet-ruler.ts). The cells of a row are read each from the page its row starts on. left and top: of the first column; step: from one to the next.
export function readBreaks(main: HTMLElement, { left, top, step, ownNumbers }: Reading): { breaks: SheetBreak[]; pages: number } {
  const found: SheetBreak[] = [];
  // How many letters of a block of the editor were read: a long value can print as several paragraphs of one.
  const read = new Map<number, number>();
  const range = main.ownerDocument.createRange();
  const pageOf = (rect: DOMRect) => Math.max(0, Math.floor((rect.left - left + step / 4) / step));
  const firstRect = (element: Element) => element.getClientRects()[0] ?? element.getBoundingClientRect();
  const start = (element: Element, page: number, at: number, row: boolean) => found.push({ page, at, letters: read.get(at) ?? 0, before: true, top: firstRect(element).top - top, row });

  const readLeaf = (block: Element, from: number, at: number): number => {
    const letters = printedLetters(block, ownNumbers);
    const before = read.get(at) ?? 0;
    const pageAt = (index: number) => {
      const { node, from: place } = letters[index]!;
      if (node instanceof Element) return pageOf(firstRect(node));
      range.setStart(node, place);
      range.setEnd(node, place + 1);
      const rects = range.getClientRects();
      return pageOf(rects[rects.length - 1] ?? firstRect(block));
    };
    let page = letters.length > 0 ? pageAt(0) : pageOf(firstRect(block));
    if (page > from) start(block, page, at, false);
    else page = from;
    const last = letters.length > 0 ? Math.max(page, pageAt(letters.length - 1)) : page;
    let low = 0;
    const wide = page < last && block.closest("td,th") ? { wide: readWholeWidth(block) } : {};
    while (page < last) {
      let high = letters.length - 1;
      while (low < high) {
        const middle = (low + high) >> 1;
        if (pageAt(middle) > page) high = middle;
        else low = middle + 1;
      }
      page = pageAt(low);
      found.push({ page, at, letters: before + low, before: false, top: 0, row: false, ...wide });
    }
    read.set(at, before + letters.length);
    return page;
  };
  const readRow = (row: Element, from: number, at: number): number => {
    const page = pageOf(firstRect(row));
    const first = row.querySelector<HTMLElement>("[style*='" + PLACE_PROPERTY + "']");
    if (page > from) start(row, page, at >= 0 || !first ? at : placeOf(first), true);
    return Math.max(from, page, ...Array.from(row.children, (cell) => readBlocks(cell, Math.max(from, page), at)));
  };
  const placeOf = (element: Element) => {
    const place = (element as HTMLElement).style?.getPropertyValue(PLACE_PROPERTY);
    return place ? Number(place) : -1;
  };
  const readBlocks = (parent: Element, from: number, within: number): number => {
    let page = from;
    if (!parent.querySelector(BLOCKS)) return readLeaf(parent, from, within);
    for (const child of parent.children) {
      if (!child.matches(BLOCKS + ",tbody,thead,tr,li,main")) continue;
      const own = placeOf(child);
      const at = own < 0 ? within : own;
      if (child.nodeName === "TR") page = readRow(child, page, at);
      else if (own >= 0 && (child as HTMLElement).style.breakInside === "avoid") {
        // A signature block goes over as one piece.
        const next = pageOf(firstRect(child));
        if (next > page) start(child, next, at, false);
        page = Math.max(page, next);
      } else if (child.matches("p,h1,h2,h3,h4,pre,hr") || !child.querySelector(BLOCKS + ",tr")) page = readLeaf(child, page, at);
      else page = readBlocks(child, page, at);
    }
    return page;
  };
  const last = readBlocks(main, 0, -1);
  return { breaks: found.sort((a, b) => a.page - b.page), pages: last + 1 };
}
