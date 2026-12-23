import type { BlockLook } from "./block-look-types";

// Which nodes of the editor can have a look, and of what kind. A list has only the space under it.
export const BLOCK_LOOK_KINDS: Readonly<Record<string, BlockLook["kind"]>> = { paragraph: "paragraph", heading: "paragraph", bulletList: "paragraph", orderedList: "paragraph", table: "table", tableCell: "cell", tableHeader: "cell" };
