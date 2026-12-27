import { isRecord } from "@/lib/db/is-record";
import { changeLetterMarks } from "./change-letter-marks";
import { BEFORE_SIZE_CSS } from "./font-size-css";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { wholeTokens } from "@/lib/templates/whole-tokens";
import { tidyLetter } from "./tidy-letter";

// Stored JSON as it is to be read. A text without a mark (letter-rule.ts) is from before fonts could be chosen: a font or size pasted into it that never
// printed (10.5pt, 2em) must not begin to. It is set aside as unprinted, not dropped, so the text stays in the pieces it was in.
// The fields of a template or a section of the library are in one piece (whole-tokens.ts). In a made document (whole has more than its text) braces are only words, and stay as they are.
export function readLetter<T>(whole: T, doc: unknown = whole): T {
  const text = doc === whole && isTiptapNode(whole) ? (wholeTokens(whole) as T) : whole;
  if (isRecord(doc) && isRecord(doc.attrs) && doc.attrs.letter != null) return tidyLetter(text);
  return tidyLetter(
    changeLetterMarks(text, (attrs) => {
      const printed = attrs.fontSize == null || (typeof attrs.fontSize === "string" && BEFORE_SIZE_CSS.test(attrs.fontSize));
      return { ...attrs, fontFamily: null, ...(printed ? {} : { fontSize: null, unprinted: attrs.fontSize }) };
    }),
  );
}
