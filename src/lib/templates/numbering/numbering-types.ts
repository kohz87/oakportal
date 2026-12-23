import type { TiptapNode } from "@/lib/templates/tiptap-types";

// One part of the text that is used, in order. id is null for text outside the sections, which is never numbered. numberStop: its number ends in a full stop.
export type NumberedPart = { id: string | null; numbered: boolean; numberStop?: boolean | null; blocks: readonly TiptapNode[] };

// Where a block stands in a numbered section. label is the number printed before it, null for a block that only stands under one. level is how many
// steps its text is moved in.
export type NumberMark = { label: string | null; level: number };

// The numbers of a document. They are worked out each time and never stored.
export type DocumentNumbers = {
  // By the node itself, so one node object may stand in only one place.
  marks: Map<TiptapNode, NumberMark>;
  // The lists and list items that became clauses. The clauses carry the numbers, so these draw no marker of their own.
  clauseLists: Set<TiptapNode>;
  // The number of each numbered section, by its id. A section with nothing to put a number on has none.
  sections: Map<string, string>;
};
