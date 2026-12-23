import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { BEFORE_SIZE_CSS } from "./font-size-css";
import type { LetterRule } from "./letter-rule";
import { listLetterMarks } from "./list-letter-marks";

// The text with the mark that says how its fonts and sizes print, on its top node. Only where it makes a difference: a text without a font or size
// has none, nor has an older one that holds only what printed then, so those are stored as they always were. The empty page setting
// that the editor writes on every text goes too.
export function stampLetter(doc: TiptapNode, rule: LetterRule, whole: unknown = doc): TiptapNode {
  const isNeeded = listLetterMarks(whole).some(({ fontFamily, fontSize }) => fontFamily != null || (fontSize != null && (rule === "now" || !BEFORE_SIZE_CSS.test(String(fontSize)))));
  const { attrs: before = {}, ...rest } = doc;
  const attrs = Object.fromEntries([...Object.entries(before).filter(([name, value]) => name !== "letter" && value !== null), ...(isNeeded ? [["letter", rule]] : [])]);
  return Object.keys(attrs).length > 0 ? { ...rest, attrs } : rest;
}
