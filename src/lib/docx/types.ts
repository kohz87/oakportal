import type { ListForm } from "@/lib/templates/block-look/block-look-types";
import type { AlignmentType, IRunOptions } from "docx";

// The character look carried down from a parent element to the text inside it.
export type RunStyle = Pick<IRunOptions, "bold" | "italics" | "strike" | "color" | "size" | "font"> & { underline?: boolean };

// One ordered list that needs its own numbering, so it counts from its own start.
export interface OrderedListEntry {
  reference: string;
  start: number;
  // Set for a list with a place of its own, bulleted or numbered: its bullet (null for numbers), and where its words and marks stand.
  own?: { bullet: string | null; form?: ListForm; leftTwips: number; hangTwips: number };
}

// Shared by all of one document: the ordered lists seen so far, and what its settings depend on.
export interface ListRegistry {
  ordered: OrderedListEntry[];
  // Set once a justified paragraph has a line break in it (build-docx.ts).
  breaksJustified?: true;
}

// A list item that has not yet put its marker on a paragraph.
export interface PendingItem {
  reference: string;
  level: number;
  instance: number;
  used: boolean;
  // How far the mark stands before the words, in a list with a place of its own.
  hangTwips?: number;
}

// Where a block is being built: the room it has, and what it inherits.
export interface BlockContext {
  widthTwips: number;
  widthPx: number;
  maxImageHeightPx: number | null;
  indentTwips: number;
  style: RunStyle;
  align: (typeof AlignmentType)[keyof typeof AlignmentType] | null;
  registry: ListRegistry;
  item: PendingItem | null;
  // How far a margin in the text's own style moves lists in: their paragraphs otherwise take their place from the numbering definition.
  listIndentTwips: number;
  // Keeping a block on one page. "lines": no paragraph is split. "all": every paragraph also stays with the next one. "group": the same, except that
  // the last paragraph may part from what follows the block.
  keep: "lines" | "all" | "group" | null;
  pageBreak: { pending: boolean };
  // Whether the mark of a paragraph and the words of a list item take the font and size of their element: only in the text of a document whose
  // paragraphs follow their words (letter-rule.ts), never in the letterhead.
  follows: boolean;
  // Whether every space prints, also several in a row (page-letter.ts).
  keepsSpaces: boolean;
  // How high the font of the page is at single spacing, as a multiple of its size.
  ownLine: number;
  // Whether the file is laid out as before Word 2013, where the place of a table is that of its text and not that of its edge (build-docx.ts).
  insideIndent?: boolean;
}
