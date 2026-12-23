// Makes every tab under root as wide as it takes to bring what follows it to the next stop of its paragraph, as Word does: a stop of its own (tabs= in its look), the place its other lines start when the first one
// stands out, and after its last own stop every half inch. Stops count from the edge of the text, or of the cell. A tab with no stop left before the right edge fills its line. For print, words that are spread
// over a justified line are kept as they are up to its last tab, which Word does too and a browser does not.
// It is sent to the printing browser as text, so it holds all it needs and uses nothing from outside.
export function layOutTabs(root: Element, forPrint: boolean): void {
  const STEP_PT = 36;
  const SELECTOR = '[style*="--oak-look:tab"],[style*="--oak-look: tab"],[data-oak-tab]';
  const pxPerPt = 96 / 72;
  const near = 0.5;
  const view = root.ownerDocument.defaultView;
  if (!view) return;
  const blocks = new Set<HTMLElement>();
  root.querySelectorAll<HTMLElement>(SELECTOR).forEach((tab) => {
    const block = tab.closest<HTMLElement>("p,h1,h2,h3,h4");
    if (block) blocks.add(block);
  });
  blocks.forEach((block) => {
    const tabs = Array.from(block.querySelectorAll<HTMLElement>(SELECTOR));
    const holder = block.closest<HTMLElement>("td,th") ?? block.closest<HTMLElement>(".ProseMirror,main") ?? (root as HTMLElement);
    const holderCss = view.getComputedStyle(holder);
    // A screen may be zoomed or scaled: every length measured on it is brought back to that of the page.
    const scale = holder.offsetWidth > 0 ? holder.getBoundingClientRect().width / holder.offsetWidth : 1;
    const edge = holder.getBoundingClientRect().left + (parseFloat(holderCss.paddingLeft) + parseFloat(holderCss.borderLeftWidth)) * scale;
    const css = view.getComputedStyle(block);
    const box = block.getBoundingClientRect();
    const left = (box.left - edge) / scale + parseFloat(css.paddingLeft);
    const right = (box.right - edge) / scale - parseFloat(css.paddingRight);
    const stops = (/--oak-look:\s*paragraph [^;]*\btabs=([\d._]+)/.exec(block.getAttribute("style") ?? "")?.[1] ?? "").split("_").filter((one) => one !== "").map((one) => Number(one) * pxPerPt);
    const last = stops.length > 0 ? stops[stops.length - 1]! : 0;
    const step = STEP_PT * pxPerPt;
    tabs.forEach((tab) => (tab.style.width = "0px"));
    const isSpread = forPrint && css.textAlign === "justify";
    const aligned = block.style.textAlign;
    if (isSpread) block.style.textAlign = "left";
    for (const tab of tabs) {
      const at = (tab.getBoundingClientRect().left - edge) / scale;
      const own = stops.find((stop) => stop > at + near);
      // The other lines of a paragraph start at its left edge, which is a stop for the first line where that stands out.
      const hanging = left > at + near ? left : Infinity;
      const usual = own === undefined ? step * (Math.floor((Math.max(at, last) + near) / step) + 1) : Infinity;
      tab.style.width = Math.max(0, Math.min(own ?? usual, hanging, right) - at) + "px";
    }
    if (!isSpread) return;
    const places = tabs.map((tab) => tab.getBoundingClientRect());
    const walker = root.ownerDocument.createTreeWalker(block, 4);
    const found: [Text, [number, number][]][] = [];
    const range = root.ownerDocument.createRange();
    for (let next = walker.nextNode() as Text | null; next; next = walker.nextNode() as Text | null) {
      if (next.parentElement?.matches(SELECTOR)) continue;
      const spaces: [number, number][] = [];
      for (let index = next.data.indexOf(" "); index >= 0; index = next.data.indexOf(" ", index + 1)) {
        range.setStart(next, index);
        range.setEnd(next, index + 1);
        const place = range.getBoundingClientRect();
        if (places.some((tab) => tab.bottom > place.top && tab.bottom <= place.bottom + 1 && place.left < tab.left)) spaces.push([index, place.width]);
      }
      if (spaces.length > 0) found.push([next, spaces]);
    }
    for (const [text, spaces] of found) {
      for (const [index, width] of spaces.reverse()) {
        const rest = text.splitText(index);
        rest.data = rest.data.slice(1);
        const space = root.ownerDocument.createElement("span");
        space.style.cssText = "display:inline-block;white-space:pre;width:" + width + "px";
        space.textContent = " ";
        rest.before(space);
      }
    }
    block.style.textAlign = aligned;
  });
}
