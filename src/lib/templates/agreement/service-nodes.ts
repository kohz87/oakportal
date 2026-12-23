import { isTag, type Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { htmlToWordBlocks } from "@/lib/templates/oak-doc/html-to-word-blocks";
import type { ServiceModel } from "@/lib/templates/sections/agreement-attrs-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { serviceLine } from "./service-line";

const LINE = { style: "single", size: 0.5 } as const;
const CELL = { lines: { top: LINE, right: LINE, bottom: LINE, left: LINE }, padding: { top: 0, right: 5.4, bottom: 0, left: 5.4 }, align: "top", exact: true } as const;

// The scope of work of one service as the lines the Word letter makes of it (html-block-nodes.ts, which this goes by, so that the two cannot part), set as the slot of the Word file is: headings as bold lines, lists with their
// signs typed.
export function serviceNodes(html: string, { lines: [first, next], off }: ServiceModel): TiptapNode[] {
  const children = (element: Element, name: string) => element.children.filter(isTag).filter((one) => one.name === name);
  const lineOf = (paragraph: Element, index: number) => serviceLine(paragraph, index === 0 ? first! : (next ?? first!), off);
  const blocks = htmlToWordBlocks(html, { paragraphProperties: undefined, runProperties: undefined });
  if (blocks.length === 0) return [{ ...first!, content: [] }];
  return blocks.map((block, index): TiptapNode => {
    if (block.name !== "w:tbl") return lineOf(block, index);
    const columns = children(childNamed(block, "w:tblGrid")!, "w:gridCol").map((one) => Number(one.attribs["w:w"]) / 20);
    const cells = (row: Element) => children(row, "w:tc").map((cell, at): TiptapNode => ({ type: "tableCell", attrs: { look: { ...CELL, width: columns[at]! } }, content: children(cell, "w:p").map(lineOf) }));
    return { type: "table", attrs: { look: { left: 0, width: columns.reduce((sum, one) => sum + one, 0) } }, content: children(block, "w:tr").map((row) => ({ type: "tableRow", content: cells(row) })) };
  });
}
