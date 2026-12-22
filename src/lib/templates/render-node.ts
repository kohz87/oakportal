import { alignStyle } from "./align-style";
import { renderChildren } from "./render-children";
import { renderCell } from "./render-cell";
import { renderTable } from "./render-table";
import { renderSectionRef } from "./render-section-ref";
import { renderTextNode } from "./render-text-node";
import type { RenderContext, TemplateScope } from "./render-types";
import { OAK_REF } from "./sections/oak-node-schemas";
import type { TiptapNode } from "./tiptap-types";

// Renders one node of the tiptap document. Covers the StarterKit nodes, lists, tables and
// the text alignment and link marks the editor can produce.
export function renderNode(node: TiptapNode, scope: TemplateScope, ctx: RenderContext): string {
  switch (node.type) {
    case "text":
      return renderTextNode(node, scope, ctx);
    case "hardBreak":
      return "<br>";
    case "paragraph": {
      const inner = renderChildren(node, scope, ctx);
      return "<p" + alignStyle(node) + ">" + (inner === "" ? "<br>" : inner) + "</p>";
    }
    case "heading": {
      const level = Math.min(4, Math.max(1, Number(node.attrs?.level) || 1));
      return "<h" + level + alignStyle(node) + ">" + renderChildren(node, scope, ctx) + "</h" + level + ">";
    }
    case "bulletList":
      return "<ul>" + renderChildren(node, scope, ctx) + "</ul>";
    case "orderedList": {
      const start = Number.isInteger(node.attrs?.start) && Number(node.attrs?.start) > 1 ? ' start="' + String(node.attrs?.start) + '"' : "";
      return "<ol" + start + ">" + renderChildren(node, scope, ctx) + "</ol>";
    }
    case "listItem":
      return "<li>" + renderChildren(node, scope, ctx) + "</li>";
    case "blockquote":
      return "<blockquote>" + renderChildren(node, scope, ctx) + "</blockquote>";
    case "codeBlock":
      return "<pre><code>" + renderChildren(node, scope, ctx) + "</code></pre>";
    case "horizontalRule":
      return "<hr>";
    case "table":
      return renderTable(node, scope, ctx);
    case "tableRow":
      return "<tr>" + renderChildren(node, scope, ctx) + "</tr>";
    case "tableCell":
    case "tableHeader":
      return renderCell(node, scope, ctx);
    case OAK_REF:
      return renderSectionRef(node, ctx);
    default:
      return renderChildren(node, scope, ctx);
  }
}
