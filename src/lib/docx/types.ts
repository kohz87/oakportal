import type { AlignmentType, IRunOptions } from "docx";

// The character look carried down from a parent element to the text inside it.
export type RunStyle = Pick<IRunOptions, "bold" | "italics" | "strike" | "color" | "size" | "font"> & { underline?: boolean };

// One ordered list that needs its own numbering, so it counts from its own start.
export interface OrderedListEntry {
  reference: string;
  start: number;
}

// Shared by every list in one document: the ordered lists seen so far.
export interface ListRegistry {
  ordered: OrderedListEntry[];
}

// A list item that has not yet put its marker on a paragraph.
export interface PendingItem {
  reference: string;
  level: number;
  instance: number;
  used: boolean;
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
  // How high the font of the page is at single spacing, as a multiple of its size.
  ownLine: number;
}
