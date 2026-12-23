// Lets the words that are too long for their place go on in the next line, widest first, until the text is no wider than its page: Chrome otherwise prints the whole document smaller to fit the widest thing in it. In a table a word has the
// share of the width its columns have. Text that fits is left as it is.
// It is sent to the printing browser as text, so it holds all it needs and uses nothing from outside.
export function breakLongWords(root: HTMLElement): void {
  const isTooWide = () => root.scrollWidth > root.clientWidth + 1;
  if (!isTooWide()) return;
  const css = getComputedStyle(root);
  const whole = root.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
  const roomOf = (element: Element): number => {
    const cell = element.closest<HTMLTableCellElement>("td,th");
    const table = cell?.closest("table");
    if (!cell || !table?.parentElement || !root.contains(table)) return whole;
    const columns = Math.max(1, ...Array.from(table.rows, (row) => Array.from(row.cells).reduce((sum, one) => sum + one.colSpan, 0)));
    return (roomOf(table.parentElement) * cell.colSpan) / columns;
  };
  const range = document.createRange();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const found: { text: Text; from: number; length: number; width: number }[] = [];
  for (let text = walker.nextNode() as Text | null; text; text = walker.nextNode() as Text | null) {
    const long = [...text.data.matchAll(/\S{8,}/g)];
    if (long.length === 0 || !text.parentElement) continue;
    const room = roomOf(text.parentElement);
    for (const { index, 0: word } of long) {
      range.setStart(text, index);
      range.setEnd(text, index + word.length);
      const width = Math.max(...Array.from(range.getClientRects(), (rect) => rect.width));
      if (width > room * 0.9) found.push({ text, from: index, length: word.length, width });
    }
  }
  const pieces = found.sort((a, b) => b.width - a.width);
  while (pieces.length > 0 && isTooWide()) {
    const { text, from, length } = pieces.shift()!;
    const word = text.splitText(from);
    const rest = word.splitText(length);
    const span = document.createElement("span");
    span.style.overflowWrap = "anywhere";
    word.replaceWith(span);
    span.append(word);
    // The words after it in the same text are in the new piece now.
    for (const one of pieces) if (one.text === text && one.from > from) Object.assign(one, { text: rest, from: one.from - from - length });
  }
}
