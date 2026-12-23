// How a paragraph, a table or a cell is set where it differs from the rest of its page, kept in the editor JSON as attrs.look. Every length is in points.

// The kinds and widths of a drawn line, as Word offers them.
export const LINE_STYLES = ["single", "double", "dotted", "dashed"] as const;
export const LINE_SIZES = [0.25, 0.5, 0.75, 1, 1.5, 2.25, 3, 4.5, 6] as const;
export type LineStyle = (typeof LINE_STYLES)[number];
export type DrawnLine = { style: LineStyle; size: (typeof LINE_SIZES)[number] };
// A line over or under a paragraph, and how far it is from the text.
export type ParagraphLine = DrawnLine & { gap: number };

// The height of a line. times: as often as the size of the text, as for the whole page. exact and least: in points; least grows with larger text in Word.
export const LINE_KINDS = ["times", "exact", "least"] as const;
export type LineHeight = { kind: (typeof LINE_KINDS)[number]; value: number };

// left and right: moved in from the edges of the text. first: the first line further in, or out when below zero.
export type ParagraphLook = { before?: number; after?: number; line?: LineHeight; left?: number; right?: number; first?: number; over?: ParagraphLine; under?: ParagraphLine };

// left: how far the table starts from the edge of the text. Without a width it is as wide as the text. seam: it goes on from the table above it, and its top line, this thick, is that
// one's bottom line.
export type TableLook = { left: number; width?: number; seam?: DrawnLine["size"] };

export const CELL_SIDES = ["top", "right", "bottom", "left"] as const;
export type CellSide = (typeof CELL_SIDES)[number];
export const CELL_ALIGNS = ["top", "middle", "bottom"] as const;
// A side without a line is null. padding: from the lines to the text. height: the least it has.
export type CellLook = { lines: Record<CellSide, DrawnLine | null>; padding: Record<CellSide, number>; align: (typeof CELL_ALIGNS)[number]; width?: number; height?: number };

export type BlockLook = { kind: "paragraph"; look: ParagraphLook } | { kind: "table"; look: TableLook } | { kind: "cell"; look: CellLook };
