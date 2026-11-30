import type { MdInline } from "./markdown-types";

// An amount, count, percentage or date-like number: optional sign or bracket, up to three currency letters or symbols
// ("S$", "$", "SGD"), digits with , and . separators, optional % and a trailing currency code. "Outstanding" or "15 Dec" is not.
const NUMERIC = /^[-+\u{2212}(]?(?:[\p{Sc}A-Z]{0,3}\s?)[-+\u{2212}]?\d[\d,.]*%?\)?(\s?[A-Z]{3})?$/u;
// Past this many characters the cell is prose that happens to start with a number and may wrap.
const MAX_LENGTH = 16;

// Whether a table cell is one short number, so the table can keep it on one line with equal-width digits.
export function isNumericMarkdownCell(nodes: readonly MdInline[]): boolean {
  if (nodes.length !== 1 || nodes[0].type !== "text") return false;
  const text = nodes[0].text.trim();
  return text.length <= MAX_LENGTH && NUMERIC.test(text);
}
