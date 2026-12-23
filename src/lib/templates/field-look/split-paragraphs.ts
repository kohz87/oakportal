import { applyMarks } from "@/lib/templates/apply-marks";
import { LOOK_PROPERTY } from "@/lib/templates/block-look/look-style";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { fieldLookOf } from "./field-look-of";

const CUT = "\u0000";

// The printed inside of a paragraph that is one field whose blank lines start new paragraphs: closed and opened again at each, looking the same. Any other paragraph comes
// back as it is. style is the paragraph's own; its page break and the place of its number stay with the first.
export function splitParagraphs(node: TiptapNode, inner: string, style: string): string {
  const [only, ...others] = node.content ?? [];
  if (!only || others.length > 0 || !fieldLookOf(only.marks)?.paragraphs) return inner;
  const [open = "", close = ""] = applyMarks(CUT, only.marks).split(CUT);
  const css = style.replace(/^ style="|"$/g, "");
  const at = css.includes(LOOK_PROPERTY) ? css.indexOf(LOOK_PROPERTY) : css.length;
  const next = css.slice(0, at).split(";").filter((part) => part !== "" && !/^(?:break-before|text-indent):/.test(part)).concat(css.slice(at) || []).join(";");
  return inner.replace(/<br>\s*(?:<br>\s*)+/g, close + "</p><p" + (next ? ' style="' + next + '"' : "") + ">" + open);
}
