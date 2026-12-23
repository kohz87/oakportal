import { applyMarks } from "./apply-marks";
import { escapeHtml } from "./escape-html";
import { fieldLookOf } from "./field-look/field-look-of";
import { fillTokens } from "./fill-tokens";
import type { RenderContext, TemplateScope } from "./render-types";
import type { TiptapNode } from "./tiptap-types";

// Renders a text node: escaped, with its field tokens filled in (preview) and its marks applied. following is the text right after it.
export function renderTextNode(node: TiptapNode, scope: TemplateScope, ctx: RenderContext, following = ""): string {
  const raw = node.text ?? "";
  const body = ctx.mode === "source" ? escapeHtml(raw) : fillTokens(raw, scope, following, fieldLookOf(node.marks));
  return applyMarks(body, node.marks);
}
