import { applyMarks } from "./apply-marks";
import { escapeHtml } from "./escape-html";
import { fillTokens } from "./fill-tokens";
import type { RenderContext, TemplateScope } from "./render-types";
import type { TiptapNode } from "./tiptap-types";

// Renders a text node: escaped, with its field tokens filled in (preview) and its marks applied.
export function renderTextNode(node: TiptapNode, scope: TemplateScope, ctx: RenderContext): string {
  const raw = node.text ?? "";
  const body = ctx.mode === "source" ? escapeHtml(raw) : fillTokens(raw, scope);
  return applyMarks(body, node.marks);
}
