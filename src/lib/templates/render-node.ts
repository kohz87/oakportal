import { OAK_TAB, TAB_HTML } from "@/lib/templates/tabs/tab-html";
import { renderAgreement } from "./agreement/render-agreement";
import { applyMarks } from "./apply-marks";
import { blockStyle } from "./block-style";
import { isEmptyInside } from "./empty-details/is-empty-inside";
import { hangsNumber } from "./numbering/hangs-number";
import { splitParagraphs } from "./field-look/split-paragraphs";
import { numberText } from "./numbering/number-text";
import { renderChildren } from "./render-children";
import { renderCell } from "./render-cell";
import { renderField } from "./render-field";
import { renderImage } from "./render-image";
import { renderTable } from "./render-table";
import { renderSectionRef } from "./render-section-ref";
import { renderTextNode } from "./render-text-node";
import type { RenderContext, TemplateScope } from "./render-types";
import { renderSignature } from "./signatures/render-signature";
import { OAK_AGREEMENT, OAK_FIELD, OAK_REF, OAK_SIGNATURE } from "./sections/oak-node-schemas";
import type { TiptapNode } from "./tiptap-types";

// Renders one node of the tiptap document. Covers the StarterKit nodes, lists, tables, the pictures and live fields of a made document, and
// the text alignment and link marks the editor can produce, with the numbers and page breaks worked out for this document.
export function renderNode(node: TiptapNode, scope: TemplateScope, ctx: RenderContext): string {
  const style = blockStyle(node, ctx);
  const number = numberText(ctx.numbers.marks.get(node), hangsNumber(node));
  // A list that became clauses: its paragraphs carry the numbers.
  if (ctx.numbers.clauseLists.has(node)) return renderChildren(node, scope, ctx);
  switch (node.type) {
    case "text":
      return renderTextNode(node, scope, ctx);
    case "hardBreak":
      return "<br>";
    case OAK_TAB:
      // Only a line under it is seen on a tab.
      return node.marks?.some((mark) => ["underline", "strike"].includes(mark.type)) ? applyMarks(TAB_HTML, node.marks) : TAB_HTML;
    case "paragraph": {
      const all = renderChildren(node, scope, ctx);
      const isEmptied = scope.emptyDetails && node.content?.length && isEmptyInside(all);
      // A resolution without wording has no line for it. Any other line whose details are empty is there, with nothing on it.
      if (isEmptied && Object.hasOwn(scope.aliases, "resolution")) return "";
      const inner = isEmptied ? "" : all;
      return "<p" + style + ">" + number + (inner === "" ? "<br>" : splitParagraphs(node, inner, style)) + "</p>";
    }
    case "heading": {
      const level = Math.min(4, Math.max(1, Number(node.attrs?.level) || 1));
      const inner = renderChildren(node, scope, ctx);
      const isEmptied = scope.emptyDetails && number === "" && node.content?.length && isEmptyInside(inner);
      return "<h" + level + style + ">" + number + (isEmptied ? "<br>" : inner) + "</h" + level + ">";
    }
    case "bulletList":
      return "<ul" + style + ">" + renderChildren(node, scope, ctx) + "</ul>";
    case "orderedList": {
      const start = Number.isInteger(node.attrs?.start) && Number(node.attrs?.start) > 1 ? ' start="' + String(node.attrs?.start) + '"' : "";
      return "<ol" + start + style + ">" + renderChildren(node, scope, ctx) + "</ol>";
    }
    case "listItem":
      return "<li>" + renderChildren(node, scope, ctx) + "</li>";
    case "blockquote":
      return "<blockquote" + style + ">" + renderChildren(node, scope, ctx) + "</blockquote>";
    case "codeBlock":
      return "<pre" + style + "><code>" + renderChildren(node, scope, ctx) + "</code></pre>";
    case "horizontalRule":
      return "<hr" + style + ">";
    case "table":
      return renderTable(node, scope, ctx);
    case "tableRow":
      return "<tr>" + renderChildren(node, scope, ctx) + "</tr>";
    case "tableCell":
    case "tableHeader":
      return renderCell(node, scope, ctx);
    case "image":
      return renderImage(node);
    case OAK_FIELD:
      return renderField(node, ctx);
    case OAK_REF:
      return renderSectionRef(node, ctx);
    case OAK_SIGNATURE:
      return renderSignature(node, scope, ctx);
    case OAK_AGREEMENT:
      return renderAgreement(node, scope, ctx);
    default:
      return renderChildren(node, scope, ctx);
  }
}
