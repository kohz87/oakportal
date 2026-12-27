// How wide the words of a cell would be on one line, in pixels: a table shares out its width by that.
export function readWholeWidth(block: Element): number {
  const isCell = block.matches("td,th");
  const copy = isCell ? block.ownerDocument.createElement("div") : (block.cloneNode(true) as HTMLElement);
  if (isCell) copy.append(...Array.from(block.childNodes, (node) => node.cloneNode(true)));
  copy.style.cssText += ";position:absolute;width:max-content;max-width:none";
  (isCell ? block : block.parentElement!).append(copy);
  const { width } = copy.getBoundingClientRect();
  copy.remove();
  return Math.ceil(width * 100) / 100;
}
