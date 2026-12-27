import { PLACE_PROPERTY } from "@/lib/templates/sheets/place-property";

const LETTER = /\S/g;

export type PrintedLetter = { node: Text | Element; from: number };

// The letters of a printed block in their order, spaces left out, each by the piece of text it stands in and where; a picture counts as one. The editor counts the same way (find-letter.ts): it draws the number of a clause beside the
// text, so that one doesn't count unless ownNumbers says it is part of the words.
export function printedLetters(block: Element, ownNumbers: boolean): PrintedLetter[] {
  const walk = block.ownerDocument.createTreeWalker(block, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  const letters: PrintedLetter[] = [];
  const isNumber = (box: Element) => {
    const of = box.parentElement;
    return (box as HTMLElement).style.display === "inline-block" && of?.firstElementChild === box && Boolean((of as HTMLElement).style.getPropertyValue(PLACE_PROPERTY));
  };
  while (walk.nextNode()) {
    const node = walk.currentNode;
    if (node.nodeName === "IMG") letters.push({ node: node as Element, from: 0 });
    if (!(node instanceof Text) || (!ownNumbers && node.parentElement !== block && isNumber(node.parentElement!))) continue;
    for (const letter of node.data.matchAll(LETTER)) letters.push({ node, from: letter.index });
  }
  return letters;
}
