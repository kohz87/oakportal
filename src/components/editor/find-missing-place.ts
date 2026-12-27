import { MISSING_NOTICE } from "@/lib/templates/gone/link-notice";
import { LINK_CODE } from "@/lib/templates/placeholder-token";

const LINES = "p,h1,h2,h3,h4,h5,h6,li,td,th,pre";

// Where a text on the screen says that a section is missing, or holds its code (find-missing-notices.ts): the first place, also with marks in it. Null when there is none.
export function findMissingPlace(text: HTMLElement): Range | null {
  const lines = new Map<Element, Text[]>();
  const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const line = walk.currentNode.parentElement!.closest(LINES) ?? text;
    lines.set(line, [...(lines.get(line) ?? []), walk.currentNode as Text]);
  }
  for (const pieces of lines.values()) {
    const words = pieces.map(({ data }) => data).join("");
    const found = [MISSING_NOTICE, LINK_CODE].flatMap((code) => [...words.matchAll(code)])[0];
    if (!found) continue;
    const range = document.createRange();
    let start = 0;
    for (const piece of pieces) {
      const end = start + piece.length;
      const [from, to] = [found.index, found.index + found[0].length];
      if (from >= start && from < end) range.setStart(piece, from - start);
      if (to > start && to <= end) range.setEnd(piece, to - start);
      start = end;
    }
    return range;
  }
  return null;
}
