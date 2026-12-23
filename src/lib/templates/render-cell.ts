import { blockStyle } from "./block-style";
import { renderChildren } from "./render-children";
import type { RenderContext, TemplateScope } from "./render-types";
import { spanAttr } from "./span-attr";
import type { TiptapNode } from "./tiptap-types";

// A table cell or header cell with its spans, and the lines and room of its own.
export function renderCell(node: TiptapNode, scope: TemplateScope, ctx: RenderContext): string {
  const tag = node.type === "tableHeader" ? "th" : "td";
  const attrs = spanAttr("colspan", node.attrs?.colspan) + spanAttr("rowspan", node.attrs?.rowspan);
  return "<" + tag + attrs + blockStyle(node, ctx) + ">" + renderChildren(node, scope, ctx) + "</" + tag + ">";
}
