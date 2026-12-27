import { applyMarks } from "./apply-marks";
import { escapeHtml } from "./escape-html";
import { fieldLookOf } from "./field-look/field-look-of";
import { fillTokens } from "./fill-tokens";
import { nameMissingFields } from "./name-missing-fields";
import type { RenderContext, TemplateScope } from "./render-types";
import type { TiptapNode } from "./tiptap-types";

// Renders a text node: escaped, with its field tokens filled in (preview) and its marks applied. following is the text right after it.
export function renderTextNode(node: TiptapNode, scope: TemplateScope, ctx: RenderContext, following = ""): string {
  const raw = node.text ?? "";
  if (ctx.mode === "source") return applyMarks(escapeHtml(raw), node.marks);
  const look = fieldLookOf(node.marks);
  const body = fillTokens(raw, scope, following, look);
  return applyMarks(ctx.namesBlanks ? nameMissingFields(body, look, ctx.names) : body, node.marks);
}
