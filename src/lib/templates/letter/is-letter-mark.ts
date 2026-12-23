import type { TiptapMark } from "@/lib/templates/tiptap-types";
import { fontSizeCss } from "./font-size-css";
import { isFontKey } from "./is-font-key";

// Whether a mark holds only a font and a size that text can have. Marks of other kinds are not looked at.
export function isLetterMark(mark: TiptapMark): boolean {
  if (mark.type !== "textStyle") return true;
  const { fontFamily = null, fontSize = null } = mark.attrs ?? {};
  return (fontFamily === null || isFontKey(fontFamily)) && (fontSize === null || fontSizeCss(fontSize) !== null);
}
