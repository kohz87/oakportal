import { wrapMark } from "./wrap-mark";
import type { TiptapMark } from "./tiptap-types";

// Wraps already-escaped inline HTML in the tags for its marks, first mark outermost.
export function applyMarks(html: string, marks: readonly TiptapMark[] | undefined): string {
  let out = html;
  for (const mark of [...(marks ?? [])].reverse()) {
    out = wrapMark(out, mark);
  }
  return out;
}
