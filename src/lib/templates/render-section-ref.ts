import { escapeHtml } from "./escape-html";
import type { RenderContext } from "./render-types";
import { sectionLabel } from "./sections/section-label";
import type { TiptapNode } from "./tiptap-types";

// A reference to a section, printed as the section's name. When the section was deleted, or is off in this document, a marked note stands in
// its place so that the gap is seen.
export function renderSectionRef(node: TiptapNode, ctx: RenderContext): string {
  const target = ctx.sections.get(String(node.attrs?.sectionId ?? ""));
  if (target?.on) return escapeHtml(sectionLabel(target.title));
  const note = target ? "section not used: " + sectionLabel(target.title) : "deleted section";
  return '<span class="tpl-missing">[' + escapeHtml(note) + "]</span>";
}
