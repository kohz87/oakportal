import { applyMarks } from "./apply-marks";
import { escapeHtml } from "./escape-html";
import type { RenderContext } from "./render-types";
import type { TiptapNode } from "./tiptap-types";

// A live field of a made document: its value, or its name in the marker when it has none, so the gap is seen. A value of several lines keeps its lines.
export function renderField(node: TiptapNode, ctx: RenderContext): string {
  const field = ctx.fields.get(node);
  const text = field?.text ?? null;
  return applyMarks(text === null ? '<span class="tpl-missing">' + escapeHtml(field?.label ?? String(node.attrs?.key ?? "")) + "</span>" : escapeHtml(text).replace(/\r\n?|\n/g, "<br>"), node.marks);
}
