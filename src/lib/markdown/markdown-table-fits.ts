import { isNumericMarkdownCell } from "./is-numeric-markdown-cell";
import type { MdInline } from "./markdown-types";

// In the 400px window a table of more than five columns is never drawn side by side; a budget above the normal one (the
// maximised desktop window) lifts the cap to ten and lets the width estimate decide the rest.
const NORMAL_MAX_COLUMNS = 5;
const WIDE_MAX_COLUMNS = 10;
// Rough widths in px at the answer's 13px table text: one character, a cell's side padding and border. The answer column is
// about 330px in the 400px window and each quote level takes 13px more, so the budget leaves room for a scrollbar and three
// quote levels (measured: a table estimated at 249px overflowed by 28px inside three quotes). Rough on purpose: it only has to say "side by side would scroll", and stacked rows are always safe.
const CHAR_PX = 7;
// Capitals (W and M reach 11 to 12px in 13px Geist) are wider than the average letter, and an all-caps cell would overflow if counted at 7px.
const CAPITAL_PX = 9;
const CELL_PX = 19;
const DEFAULT_BUDGET_PX = 240;
// Words in links and code may break anywhere, so only this many of their characters hold the column open.
const BREAKABLE_CHARS = 8;

// Whether a table can be drawn side by side in the answer window without a column breaking a word or the page scrolling
// sideways: at most five columns (ten when the budget is above the normal one), and the longest unbreakable word of every column (a short number counts whole, as the
// table keeps it on one line) adds up to less than the window. Anything else is drawn as stacked rows. The budget is the
// 400px window's unless the caller knows the answer column is wider (the maximised window passes one measured from its width).
export function markdownTableFits(
  head: readonly (readonly MdInline[])[],
  rows: readonly (readonly (readonly MdInline[])[])[],
  budgetPx: number = DEFAULT_BUDGET_PX,
): boolean {
  if (head.length > (budgetPx > DEFAULT_BUDGET_PX ? WIDE_MAX_COLUMNS : NORMAL_MAX_COLUMNS)) return false;
  const wordPx = (word: string): number => {
    let px = 0;
    for (const ch of word) px += ch !== ch.toLowerCase() ? CAPITAL_PX : CHAR_PX;
    return px;
  };
  const longestWord = (nodes: readonly MdInline[], breakable: boolean): number => {
    let longest = 0;
    for (const node of nodes) {
      if (node.type === "text" || node.type === "code") {
        const cap = breakable || node.type === "code" ? BREAKABLE_CHARS : Infinity;
        for (const word of node.text.split(/\s+/)) longest = Math.max(longest, wordPx(cap === Infinity ? word : word.slice(0, cap)));
      } else if (node.type !== "br") {
        longest = Math.max(longest, longestWord(node.children, breakable || node.type === "link"));
      }
    }
    return longest;
  };
  let width = 0;
  for (let col = 0; col < head.length; col++) {
    let widest = longestWord(head[col], false);
    for (const row of rows) {
      const cell = row[col] ?? [];
      const px = isNumericMarkdownCell(cell) ? wordPx((cell[0] as { text: string }).text.trim()) : longestWord(cell, false);
      widest = Math.max(widest, px);
    }
    width += widest + CELL_PX;
  }
  return width <= budgetPx;
}
