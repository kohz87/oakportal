import type { Paragraph, Table } from "docx";
import { isTag, isText, type ChildNode } from "domhandler";
import { blockElement } from "./block-element";
import { paragraphBlock } from "./paragraph-block";
import type { BlockContext } from "./types";

const BLOCK_TAGS = new Set([
  "p", "div", "main", "section", "article", "header", "footer", "h1", "h2", "h3", "h4", "h5", "h6",
  "ul", "ol", "blockquote", "pre", "hr", "table", "figure", "center",
]);

// Turns sibling nodes into Word blocks. Block elements become their own blocks; loose text and inline
// elements between them are gathered into paragraphs.
export function blockNodes(nodes: ChildNode[], ctx: BlockContext): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [];
  let loose: ChildNode[] = [];
  const flush = () => {
    if (loose.some((node) => (isText(node) ? node.data.trim() !== "" : isTag(node)))) out.push(paragraphBlock(loose, ctx));
    loose = [];
  };
  for (const node of nodes) {
    if (isTag(node) && BLOCK_TAGS.has(node.name)) {
      flush();
      out.push(...blockElement(node, ctx));
    } else {
      loose.push(node);
    }
  }
  flush();
  return out;
}
