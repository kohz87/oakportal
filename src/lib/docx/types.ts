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
  pageBreak: { pending: boolean };
}
