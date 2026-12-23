import type { BlockLook } from "./block-look-types";

// Which nodes of the editor can have a look, and of what kind. A tab in a line has one that is always the same (tab-html.ts).
export const BLOCK_LOOK_KINDS: Readonly<Record<string, BlockLook["kind"]>> = { paragraph: "paragraph", heading: "paragraph", bulletList: "list", orderedList: "list", table: "table", tableCell: "cell", tableHeader: "cell" };
