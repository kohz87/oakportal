// Breaks and fills the lines of justified text as Word does, where a browser does it otherwise. A line that ends in a line break is as wide as the others. And with squeezes (files of Word 2013 and later) one more word
// goes on a line when that narrows its spaces by no more than half of what they would else have been widened by, and by a quarter at most; measured on what LibreOffice makes of such files.
// Only the spaces of such a line are set, so the page breaks as before. Paragraphs with a tab are left alone (lay-out-tabs.ts).
// It is sent to the printing browser as text, so it holds all it needs and uses nothing from outside.
export function layOutJustified(root: Element, squeezes: boolean): void {
  const MOST = 0.247;
  const SPARE = 0.4;
  type Word = { node: Text; start: number; end: number; left: number; right: number; spaces: number; ends: boolean; inner: number };
  const page = root.ownerDocument;
  const view = page.defaultView;
  if (!view) return;
  const range = page.createRange();
  // The words of a paragraph: with so many spaces before them (one for all that print as one), or the last before a line break (ends). Null when one of them is itself broken over two lines.
  const read = (block: HTMLElement): { words: Word[]; space: number } | null => {
    const words: Word[] = [];
    let space = 0;
    let before = 0;
    const keeps = view.getComputedStyle(block).whiteSpace.startsWith("pre");
    // How many spaces of a text print between two places in it.
    const count = (text: string) => (keeps ? text.length : text.length > 0 ? 1 : 0);
    // The number of a heading stands in a box of its own. (A filter for the walker would not do: the page runs no scripts, and that is one.)
    const boxes = Array.from(block.querySelectorAll("*")).filter((one) => view.getComputedStyle(one).display === "inline-block");
    const walker = page.createTreeWalker(block, 5);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.nodeName === "BR") {
        if (words.length > 0) words[words.length - 1]!.ends = true;
        before = 0;
      }
      if (node.nodeType !== 3 || boxes.some((box) => box.contains(node))) continue;
      const text = node as Text;
      let last = 0;
      // A word may break after its hyphens.
      for (const found of text.data.matchAll(/[^ \t\r\n-]*-+|[^ \t\r\n-]+/g)) {
        const start = found.index;
        before = keeps ? before + count(text.data.slice(last, start)) : Math.max(before, count(text.data.slice(last, start)));
        const earlier = words[words.length - 1];
        range.setStart(text, start);
        range.setEnd(text, start + found[0].length);
        const places = range.getClientRects();
        if (places.length !== 1) return null;
        const word: Word = { node: text, start, end: start + found[0].length, left: places[0]!.left, right: places[0]!.right, spaces: before, ends: false, inner: found[0].split("\u00a0").length - 1 };
        if (space === 0 && earlier?.node === text && start - earlier.end === 1 && word.left > earlier.right) space = word.left - earlier.right;
        words.push(word);
        [last, before] = [word.end, 0];
      }
      before = keeps ? before + count(text.data.slice(last)) : Math.max(before, count(text.data.slice(last)));
    }
    return { words, space };
  };
  const setSpaces = (block: HTMLElement, from: Word, to: Word, px: number) => {
    const texts: Text[] = [];
    const walker = page.createTreeWalker(block, 4);
    let isIn = false;
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      if (node === from.node) isIn = true;
      if (isIn) texts.push(node);
      if (node === to.node) break;
    }
    for (const text of texts) {
      let part = text;
      if (text === to.node && to.end < text.data.length) text.splitText(to.end);
      if (text === from.node && from.start > 0) part = text.splitText(from.start);
      const span = page.createElement("span");
      span.style.wordSpacing = px + "px";
      part.before(span);
      span.append(part);
    }
  };
  for (const block of Array.from(root.querySelectorAll<HTMLElement>("p,h1,h2,h3,h4"))) {
    const css = view.getComputedStyle(block);
    if (css.textAlign !== "justify" || block.querySelector('[style*="--oak-look:tab"]')) continue;
    const aligned = block.style.textAlign;
    block.style.textAlign = "left";
    const edge = block.getBoundingClientRect().right - parseFloat(css.paddingRight) - parseFloat(css.borderRightWidth);
    let found = read(block);
    for (let first = 0; found && first < found.words.length; ) {
      const { words, space } = found;
      let next = first + 1;
      while (next < words.length && !words[next - 1]!.ends && words[next]!.left >= words[next - 1]!.right - 1) next++;
      const [start, last] = [words[first]!, words[next - 1]!];
      const line = words.slice(first, next);
      const spaces = line.reduce((all, word, index) => all + (index > 0 ? word.spaces : 0), 0) + line.reduce((all, word) => all + word.inner, 0);
      const spare = edge - last.right;
      let used = next;
      if (spaces > 0 && space > 0) {
        if (last.ends) {
          if (next < words.length && spare > SPARE) setSpaces(block, start, last, (spare - SPARE) / spaces);
        } else if (squeezes && next < words.length) {
          let to = next;
          while (to + 1 < words.length && !words[to]!.ends && words[to + 1]!.spaces === 0 && !/-$/.test(words[to]!.node.data.slice(0, words[to]!.end))) to++;
          const more = words.slice(next, to + 1);
          const added = more[0]!.spaces;
          const all = spaces + added + more.reduce((sum, word) => sum + word.inner, 0);
          const over = more[more.length - 1]!.right - more[0]!.left + added * space - spare;
          const [narrower, wider] = [over / (all * space), spare / (spaces * space)];
          if (over > 0 && narrower <= MOST && narrower <= wider / 2) {
            setSpaces(block, start, more[more.length - 1]!, -(over + SPARE) / all);
            used = to + 1;
          }
        }
      }
      if (used !== next || last.ends) found = read(block);
      first = used;
    }
    block.style.textAlign = aligned;
  }
}
