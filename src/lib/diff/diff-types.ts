// One run of a text compared with another: the same in both, only in the old one (removed) or only in the new one (added).
export type DiffPart = { kind: "same" | "added" | "removed"; text: string };

// How a block is drawn in the compare view.
export type BlockLook = "p" | "h1" | "h2" | "h3" | "h4" | "li" | "row" | "quote" | "pre" | "rule" | "picture";

// One block of a document (a paragraph, heading, list item, table row, rule or picture). format is a signature of everything about it that
// is not its words (bold, alignment, the list it is in), only ever compared, never shown.
export type DiffBlock = { text: string; look: BlockLook; format: string };

// One line of a compared document. before is null for a block only the new text has, after for one only the old text has.
// formatOnly: the words are the same, the look is not.
export type DiffRow = { kind: "same" | "added" | "removed" | "changed"; before: DiffBlock | null; after: DiffBlock | null; parts: DiffPart[]; formatOnly: boolean };
