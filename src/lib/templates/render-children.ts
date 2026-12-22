import type { RenderContext, TemplateScope } from "./render-types";
import type { TiptapNode } from "./tiptap-types";
import { renderNode } from "./render-node";
import { renderTextNode } from "./render-text-node";

// The rendered children of a node, in order. A text is given the one after it, so a value ending in "." is not doubled by a sentence's own
// full stop that is set differently (a bold name before a plain stop).
export function renderChildren(node: TiptapNode, scope: TemplateScope, ctx: RenderContext): string {
  return (node.content ?? []).map((child, index, all) => (child.type === "text" ? renderTextNode(child, scope, ctx, all[index + 1]?.text) : renderNode(child, scope, ctx))).join("");
}
