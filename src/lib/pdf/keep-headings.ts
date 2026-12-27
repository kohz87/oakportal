// Keeps each heading on the page of the first lines after it, also when those stand in the next section: h1 to h4, the title of a numbered section, and a short line of its own in capitals or bold. Blank lines after a heading go with it.
// Told by the words alone, so that nothing is added to what is stored. It is sent to the printing browser as text, so it holds all it needs and uses nothing from outside; the editors do the same on their sheets (make-sheet-ruler.ts).
export function keepHeadings(root: HTMLElement): void {
  const LONGEST = 200;
  // More short lines than this one after the other are an address or a list, not headings.
  const MOST = 4;
  const WHOLE = 'table,ul,ol,blockquote,pre,div[style*="break-inside"]';
  const blocks = Array.from(root.querySelectorAll<HTMLElement>("p,h1,h2,h3,h4,hr,img," + WHOLE)).filter((block) => !block.parentElement!.closest("p,h1,h2,h3,h4," + WHOLE));
  const isBlank = (block: HTMLElement) => block.nodeName === "P" && block.textContent!.trim() === "" && !block.querySelector("img");
  const isBold = (block: HTMLElement, number: Element | null) => {
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) if (walker.currentNode.textContent!.trim() !== "" && !number?.contains(walker.currentNode) && !walker.currentNode.parentElement!.closest("strong,b")) return false;
    return true;
  };
  const isHeading = (block: HTMLElement) => {
    if (/^H[1-4]$/.test(block.nodeName)) return block.textContent!.trim() !== "";
    if (block.nodeName !== "P") return false;
    const first = block.firstElementChild;
    const number = first instanceof HTMLElement && first.style.display === "inline-block" && first.style.minWidth !== "" ? first : null;
    const label = number?.textContent ?? "";
    const words = block.textContent!.slice(label.length).trim();
    if (words === "" || words.length > LONGEST) return false;
    // A clause (1.1, (a)) is text, however short.
    const isTitle = /^\d+\.?$/.test(label.trim());
    if (label !== "" && !isTitle) return false;
    const isLoud = (words === words.toUpperCase() && words !== words.toLowerCase()) || isBold(block, number);
    return isTitle ? isLoud || !/[.;,:]$/.test(words) : isLoud && !/[.;,]$/.test(words);
  };
  const headings = blocks.map(isHeading);
  blocks.forEach((block, at) => {
    if (!headings[at]) return;
    let end = at;
    while (headings[end + 1]) end++;
    let start = at;
    while (headings[start - 1]) start--;
    if (end - start >= MOST && end !== at) return;
    block.style.breakAfter = "avoid";
    for (let next = at + 1; next < blocks.length && isBlank(blocks[next]!); next++) blocks[next]!.style.breakAfter = "avoid";
  });
}
