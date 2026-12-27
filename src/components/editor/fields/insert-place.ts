import type { EditorState } from "@tiptap/pm/state";
import { wordEnd } from "./word-end";

const CODES = /\{\{[^{}]*\}\}/g;
// The end of a word in writing that puts no spaces between its words.
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]\p{M}*$/u;

// Where a field goes in: in the place of what is selected, else where the cursor is, but never into the middle of a word (word-end.ts) or of another field: then behind it. spaced: it came out of a word, so a space goes before it, but not in writing without spaces.
export function insertPlace({ doc, selection }: Pick<EditorState, "doc" | "selection">): { from: number; to: number; spaced: boolean } {
  const { from, to, empty, $from } = selection;
  if (!empty || !$from.parent.isTextblock) return { from, to, spaced: false };
  const start = $from.start();
  // Every piece in a line that is not text takes one place, so letters and places are counted alike.
  const text = doc.textBetween(start, $from.end(), undefined, "*");
  const at = from - start;
  const code = [...text.matchAll(CODES)].find((one) => at > one.index && at < one.index + one[0].length);
  const end = code ? code.index + code[0].length : wordEnd(text, at);
  return { from: start + end, to: start + end, spaced: !code && end > at && !UNSPACED.test(text.slice(0, end)) };
}
