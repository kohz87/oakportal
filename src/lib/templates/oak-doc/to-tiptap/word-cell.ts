import { isTag, type Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { Converter, Scope } from "./convert-types";
import { fieldBlock } from "./field-block";
import { listNodes } from "./list-nodes";
import type { WordCell } from "./table-rows";
import { wordBlocks } from "./word-blocks";

const EMPTY: TiptapNode = { type: "paragraph" };

// One Word table cell. field: the field control around the whole cell, whose value is then the cell's text.
export function wordCell(cx: Converter, cell: Element, scope: Scope, field?: Element): WordCell {
  const properties = childNamed(cell, "w:tcPr");
  const merge = childNamed(properties, "w:vMerge");
  const inside = { ...scope, inCell: true };
  const blocks = field ? fieldBlock(cx, field, inside) : wordBlocks(cx, cell.children.filter(isTag), inside);
  const content = listNodes(blocks);
  return {
    element: cell,
    span: Math.max(1, Number(childNamed(properties, "w:gridSpan")?.attribs["w:val"]) || 1),
    merge: !merge ? "none" : merge.attribs["w:val"] === "restart" ? "start" : "more",
    content: content.length > 0 ? content : [EMPTY],
  };
}
