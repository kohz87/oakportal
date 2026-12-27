import type { PageFont } from "@/lib/templates/template-page-css";

// Where a page of the printed document starts, as the ruler found it (read-breaks.ts).
export type SheetBreak = {
  // The page that starts here: 1 is the second one.
  page: number;
  // The block of the editor it starts in or before (PLACE_PROPERTY), and how many letters of that block, spaces not counted, stand on the pages before.
  at: number;
  letters: number;
  // before: the page starts with a whole block (or row), top pixels under the edge of the text; else with a line inside one.
  before: boolean;
  top: number;
  // It starts with a whole table row, not only with what one of its cells holds.
  row: boolean;
  // Of a line inside a cell of a table: how wide its words would be on one line. The browser's own Print breaks the cell there, and the columns would else become others.
  wide?: number;
};

// What the PDF does to a word too long for its place (break-long-words.ts): the letters from, up to to, of the block at stand in one piece, after which (end) or in which (inside) a line may end. Or the width of the table that block is in. Or bare: the block prints without the space
// after a paragraph, because its words stand in none. Or cell: how wide the cell that block is in prints, in a table that is wide (pixels), for the pieces of a table that was cut (look.cut): they print as one table, whose columns all its words make.
export type SheetCut = { at: number; from: number; to: number; inside: boolean; end: boolean } | { at: number; width: string } | { at: number; bare: true } | { at: number; cell: number; wide: number };

// The document as it prints, for the ruler. ownNumbers: the numbers of its clauses are part of its words, as in an older made document; else the editor only draws them.
export type PrintedCopy = { body: string; font: PageFont; ownNumbers: boolean };

// The room the editor leaves before the page a break starts, as it is now: at is where that page's first line or block stands, height how much of that is the room.
export type SheetRoom = { page: number; top: number; at: number; height: number };

export type DrawnSheet = { top: number; height: number; textEnd: number };
