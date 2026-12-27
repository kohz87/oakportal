// Where the words in these parts of the paper stand on the screen, first to last; null when none is drawn. The room between two sheets is no words: a section that starts on a new page has most of the page before it in its box.
export function wordsBox(parts: Iterable<Element>): { top: number; bottom: number } | null {
  const found: DOMRect[] = [];
  const range = document.createRange();
  for (const part of parts) {
    const before = found.length;
    const walk = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const text = walk.currentNode as Text;
      if (text.data.trim() === "" || text.parentElement?.closest(".oak-room")) continue;
      // The code of a field has no size: its name is drawn around it.
      const named = text.parentElement?.closest(".tpl-token-named");
      range.selectNodeContents(text);
      found.push(...(named ?? range).getClientRects());
    }
    // An empty section, or only a line to sign on.
    if (found.length === before) found.push(...[...part.children].filter((one) => !one.classList.contains("oak-room")).map((one) => one.getBoundingClientRect()));
  }
  const seen = found.filter(({ height }) => height > 0);
  return seen.length === 0 ? null : { top: Math.min(...seen.map(({ top }) => top)), bottom: Math.max(...seen.map(({ bottom }) => bottom)) };
}
