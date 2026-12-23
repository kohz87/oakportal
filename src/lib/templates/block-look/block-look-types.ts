// How a paragraph, a table or a cell is set where it differs from the rest of its page, kept in the editor JSON as attrs.look. Every length is in points.

// The kinds and widths of a drawn line, as Word offers them.
export const LINE_STYLES = ["single", "double", "dotted", "dashed"] as const;
export const LINE_SIZES = [0.25, 0.5, 0.75, 1, 1.5, 2.25, 3, 4.5, 6] as const;
export type LineStyle = (typeof LINE_STYLES)[number];
export type DrawnLine = { style: LineStyle; size: (typeof LINE_SIZES)[number] };
// A line over or under a paragraph, and how far it is from the text.
export type ParagraphLine = DrawnLine & { gap: number };

// How a paragraph stands across two pages: next: on the page of the one after it, lines: whole on one page, loose: a single line of it may stand alone on a page.
export const PAGE_HOLDS = ["next", "lines", "loose"] as const;
export type PageHold = (typeof PAGE_HOLDS)[number];

// The height of a line. times: as often as the size of the text, as for the whole page. exact and least: in points; least grows with larger text in Word.
export const LINE_KINDS = ["times", "exact", "least"] as const;
export type LineHeight = { kind: (typeof LINE_KINDS)[number]; value: number };

// How Word sets two paragraphs that meet. style: paragraphs of one style have the same number. alike: no space between it and one of its own style. lines: neighbours with the same number (not 0) are drawn as one block, with only
// the line between them, if any. adds: its space before and after, in a file that adds the two up where others take the larger one.
export type Meeting = { style: number; alike?: true; lines: number; between?: ParagraphLine; adds?: { before: number; after: number } };

// left and right: moved in from the edges of the text. first: the first line further in, or out when below zero. tabs: where a tab goes to, from the edge of the text (of the cell, in
// a table), from left to right; after the last one, and without any, to every half inch (tabs/lay-out-tabs.ts). room: an empty line that is there on
// purpose, by itself between two sections; one without it is what is left of a text somebody took away, which a live document does not print.
// meets: what it does where it meets the paragraph printed next to it, when only the printing tells which that is (settle-meetings.ts); a printed page has only what it came to.
export type ParagraphLook = { before?: number; after?: number; line?: LineHeight; left?: number; right?: number; first?: number; over?: ParagraphLine; under?: ParagraphLine; tabs?: number[]; room?: true; pages?: PageHold[]; meets?: Meeting };

// How a list is set. left: how far its words start from the edge of the text around it, hang: how far before them its bullet or number stands, mark: the bullet. after: the space under it.
// form: its numbers, where they are not 1., 2., 3. Without a left it stands where every list does.
export const LIST_MARKS = { disc: "•", circle: "◦", square: "▪", dash: "–" } as const;
export type ListMark = keyof typeof LIST_MARKS;
// The numbers of a list: how they are written, and what stands around them ("1.", "a)", "(i)", "A").
export const LIST_NUMBERS = ["decimal", "lower-alpha", "upper-alpha", "lower-roman", "upper-roman"] as const;
export const LIST_BRACKETS = { stop: ["", "."], close: ["", ")"], both: ["(", ")"], none: ["", ""] } as const;
export type ListForm = { numbers: (typeof LIST_NUMBERS)[number]; around: keyof typeof LIST_BRACKETS };
export type ListLook = { after?: number; left?: number; hang?: number; mark?: ListMark; form?: ListForm };

// left: how far the table starts from the edge of the text. Without a width it is as wide as the text. seam: it goes on from the table above it, and its top line, this thick, is that
// one's bottom line. cut: it is a piece of a table that was cut where rows come and go or repeat; pieces with the same number that print one after the other are one table (settle-cut-tables.ts).
export type TableLook = { left: number; width?: number; seam?: DrawnLine["size"]; cut?: number };

export const CELL_SIDES = ["top", "right", "bottom", "left"] as const;
export type CellSide = (typeof CELL_SIDES)[number];
export const CELL_ALIGNS = ["top", "middle", "bottom"] as const;
// A side without a line is null. padding: from the lines to the text. height: the least it has. whole: its row is not parted by the end of a page. edge: the line it has instead at the top or bottom of the whole table, for a cell of a table that
// was cut in pieces, any of which may be the first or last to print (settle-cut-tables.ts); a printed page has only the line it came to. exact: its lines take no more room than in Word, where a browser prints thin ones thicker,
// and a word too long for it goes on in the next line instead of making it wider.
export type CellLook = { lines: Record<CellSide, DrawnLine | null>; padding: Record<CellSide, number>; align: (typeof CELL_ALIGNS)[number]; width?: number; height?: number; whole?: true; exact?: true; edge?: { top: DrawnLine | null; bottom: DrawnLine | null } };

// A tab in a line of text has no settings: where it goes is its paragraph's.
export type TabLook = Record<string, never>;

export type BlockLook = { kind: "paragraph"; look: ParagraphLook } | { kind: "list"; look: ListLook } | { kind: "tab"; look: TabLook } | { kind: "table"; look: TableLook } | { kind: "cell"; look: CellLook };
