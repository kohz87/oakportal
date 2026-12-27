// Whether these words stand on the screen in this part of the page: not folded away, not in a pane that is not shown. The text of a document and the line that repeats a reason (StopLine) do not count.
export function isSaidIn(root: HTMLElement, words: string): boolean {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (node) => (node instanceof Element ? (node.matches(".ProseMirror,.gen-line") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP) : NodeFilter.FILTER_ACCEPT));
  while (walker.nextNode()) {
    const { textContent, parentElement } = walker.currentNode;
    if (textContent!.includes(words) && parentElement!.checkVisibility({ visibilityProperty: true })) return true;
  }
  return false;
}
