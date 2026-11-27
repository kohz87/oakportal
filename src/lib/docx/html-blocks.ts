import type { Paragraph, Table } from "docx";
import { parseDocument } from "htmlparser2";
import { blockNodes } from "./block-nodes";
import type { BlockContext } from "./types";

// Word blocks for a piece of document HTML.
export function htmlBlocks(html: string, ctx: BlockContext): (Paragraph | Table)[] {
  return blockNodes(parseDocument(html).children, ctx);
}
