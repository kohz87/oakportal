import { blockStyle } from "./block-style";
import { renderChildren } from "./render-children";
import type { RenderContext, TemplateScope } from "./render-types";
import type { TiptapNode } from "./tiptap-types";

// The body of a table, with its rows and cells; the wrapper is added by renderNode.
export function renderTable(node: TiptapNode, scope: TemplateScope, ctx: RenderContext): string {
  return '<table class="tpl-table"' + blockStyle(node, ctx) + "><tbody>" + renderChildren(node, scope, ctx) + "</tbody></table>";
}
