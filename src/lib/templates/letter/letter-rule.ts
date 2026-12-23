import { isRecord } from "@/lib/db/is-record";
import { listLetterMarks } from "./list-letter-marks";

// How the fonts and sizes of a text print. "now": as chosen, and a paragraph, its number and its bullet follow the words in it. "kept": a text
// from before fonts could be chosen that holds sizes from then; its paragraphs stay as they were, so that nothing nobody touched moves.
export type LetterRule = "now" | "kept";

// The rule of a text: the mark stored on it (stamp-letter.ts), or without one "kept" when it holds a font or size. A text without either has nothing
// from before to keep. whole: everything that belongs to the text, when that is more than the text itself (a live document's values).
export function letterRule(doc: unknown, whole: unknown = doc): LetterRule {
  const mark = isRecord(doc) && isRecord(doc.attrs) ? doc.attrs.letter : null;
  if (mark === "now" || mark === "kept") return mark;
  return listLetterMarks(whole).some(({ fontFamily, fontSize }) => fontFamily != null || fontSize != null) ? "kept" : "now";
}
