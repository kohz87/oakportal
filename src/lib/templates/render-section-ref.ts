import { escapeHtml } from "./escape-html";
import { deadRefText } from "./numbering/dead-ref-text";
import type { RenderContext } from "./render-types";
import { sectionLabel } from "./sections/section-label";
import type { TiptapNode } from "./tiptap-types";

// A reference to a section, printed as the section's number, or its name when it has none. When the section was deleted, or is off in this
// document, a marked note stands in its place: the gap is seen, and it stops the document from being finalised (find-dead-refs.ts).
export function renderSectionRef(node: TiptapNode, ctx: RenderContext): string {
  const id = String(node.attrs?.sectionId ?? "");
  const target = ctx.sections.get(id);
  if (target?.on) return ctx.numbers.sections.get(id) ?? escapeHtml(sectionLabel(target.title));
  return '<span class="tpl-missing">' + escapeHtml(deadRefText(target?.title ?? null)) + "</span>";
}
