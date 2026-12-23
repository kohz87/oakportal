import type { Editor } from "@tiptap/core";
import { paragraphLookSchema } from "@/lib/templates/block-look/block-look-schemas";
import type { ParagraphLook } from "@/lib/templates/block-look/block-look-types";
import { selectedParagraphs } from "./selected-paragraphs";

// Changes the spacing, lines or tab stops of the selected paragraphs; undefined gives one back to the template, and null everything a person can set here. The place of the paragraph
// (its indents) is kept. One step for Undo.
export function setParagraphLook(editor: Editor, change: Partial<Record<"before" | "after" | "line" | "over" | "under" | "tabs", unknown>> | null): void {
  const { state, view } = editor;
  const tr = state.tr;
  for (const { pos, node } of selectedParagraphs(state)) {
    const now = (node.attrs.look ?? {}) as ParagraphLook;
    // One whose space or lines a person sets has them whatever is next to it.
    const own = change === null || ["before", "after", "over", "under"].some((name) => Object.hasOwn(change, name));
    const next = { ...now, ...(own ? { meets: undefined } : {}), ...(change ?? { before: undefined, after: undefined, line: undefined, over: undefined, under: undefined, tabs: undefined }) };
    const kept = Object.fromEntries(Object.entries(next).filter(([, value]) => value !== undefined));
    if (paragraphLookSchema.safeParse(kept).success) tr.setNodeAttribute(pos, "look", Object.keys(kept).length > 0 ? kept : null);
  }
  if (tr.docChanged) view.dispatch(tr);
}
