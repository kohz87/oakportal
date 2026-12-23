import { applyMarks } from "./apply-marks";
import { escapeHtml } from "./escape-html";
import { deadRefText } from "./numbering/dead-ref-text";
import type { RenderContext } from "./render-types";
import { sectionLabel } from "./sections/section-label";
import type { TiptapNode } from "./tiptap-types";

// A reference to a section, printed as the section's number, or its name when it has none. When the section was deleted, or is off in this
// document, a marked note stands in its place: the gap is seen, and it stops the document from being finalised (find-dead-refs.ts).
export function renderSectionRef(node: TiptapNode, ctx: RenderContext): string {
  // Only a font and size count: a reference never printed its other marks, nor a size in a text from before there were fonts.
  const look = node.marks?.filter((mark) => mark.type === "textStyle").map(({ type, attrs }) => ({ type, attrs: { fontFamily: attrs?.fontFamily, fontSize: ctx.follows ? attrs?.fontSize : null } }));
  const id = String(node.attrs?.sectionId ?? "");
  const target = ctx.sections.get(id);
  if (target?.on) return applyMarks(ctx.numbers.sections.get(id) ?? escapeHtml(sectionLabel(target.title)), look);
  return applyMarks('<span class="tpl-missing">' + escapeHtml(deadRefText(target?.title ?? null)) + "</span>", look);
}
