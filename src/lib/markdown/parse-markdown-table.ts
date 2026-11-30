import { parseMarkdownInline } from "./parse-markdown-inline";
import { splitMarkdownTableRow } from "./split-markdown-table-row";
import type { MdAlign, MdBlock } from "./markdown-types";

const SEPARATOR_CELL = /^:?-+:?$/;
// Widths and heights past these are not a table an answer would hold; they stay a paragraph, so a crafted 4000
// characters cannot ask the page to draw hundreds of thousands of cells.
const MAX_COLUMNS = 20;
const MAX_ROWS = 200;
const NO_CELL: never[] = [];

type TableBlock = Extract<MdBlock, { type: "table" }>;

// A GFM pipe table starting at lines[start]: a header row, then a separator row (---, :---, ---:, :---:) with the same
// number of cells. Without that separator the lines are not a table (null). Body rows run to the first blank or pipeless
// line; short rows are padded and long rows cut to the header's width.
export function parseMarkdownTable(lines: readonly string[], start: number): { block: TableBlock; next: number } | null {
  const headLine = lines[start];
  const sepLine = lines[start + 1];
  if (sepLine === undefined || !headLine.includes("|") || !sepLine.includes("|")) return null;
  const sep = splitMarkdownTableRow(sepLine);
  if (!sep.every((cell) => SEPARATOR_CELL.test(cell))) return null;
  const head = splitMarkdownTableRow(headLine);
  if (head.length !== sep.length || head.length > MAX_COLUMNS) return null;
  const align: MdAlign[] = sep.map((cell) => {
    const left = cell.startsWith(":");
    const right = cell.endsWith(":");
    return left && right ? "center" : right ? "right" : left ? "left" : null;
  });
  const rows: TableBlock["rows"] = [];
  let next = start + 2;
  while (next < lines.length && rows.length < MAX_ROWS && lines[next].trim() !== "" && lines[next].includes("|")) {
    const cells = splitMarkdownTableRow(lines[next]);
    rows.push(head.map((_, col) => (cells[col] ? parseMarkdownInline(cells[col]) : NO_CELL)));
    next++;
  }
  return { block: { type: "table", align, head: head.map((cell) => parseMarkdownInline(cell)), rows }, next };
}
