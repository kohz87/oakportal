import type { RenderContext, TemplateScope } from "./render-types";
import type { TiptapNode } from "./tiptap-types";
import { renderNode } from "./render-node";

// The rendered children of a node, in order.
export function renderChildren(node: TiptapNode, scope: TemplateScope, ctx: RenderContext): string {
  return (node.content ?? []).map((child) => renderNode(child, scope, ctx)).join("");
}
