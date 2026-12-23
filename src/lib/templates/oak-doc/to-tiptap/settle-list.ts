import { roundPoints } from "@/lib/templates/block-look/round-points";
import type { ListLook } from "@/lib/templates/block-look/block-look-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { addNote } from "./add-note";
import type { Converter } from "./convert-types";

const WHAT = "The bullet or number of this list, or its words, do not stand exactly where they do in Word.";

// The place a list has in Word, from its first line: how far its words are moved in from those around it (outer, in points) and how far before them its bullet or number stands. Null, with a note, for a list Oakportal cannot
// place: one whose bullet does not stand out before the words, is not followed by a tab, or goes to a stop on the way.
export function settleList(cx: Converter, list: TiptapNode, outer: number): ListLook | null {
  const first = list.content?.[0]?.content?.[0];
  const format = first && cx.formats.get(first);
  if (!format?.listed) return null;
  const { spacing, listed, place } = format;
  cx.place = place;
  // A file without styles says nothing of places, and a list without one of its own has the usual numbers.
  if (!cx.defaults) {
    if (listed.form) addNote(cx, "changed", "number-style", "Word numbers this list in its own way. It is numbered 1., 2., 3. now.", undefined, listed.form.numbers);
    return null;
  }
  if (list.type === "bulletList" && !listed.mark) addNote(cx, "changed", "list-mark", "The bullet of this list is one Oakportal has not. It prints as a round one.");
  const from = spacing.left + spacing.first;
  const fits = spacing.first < 0 && listed.after === "tab" && listed.align === "left" && !spacing.tabs.some(({ at }) => at > from && at < spacing.left);
  if (!fits) {
    addNote(cx, "changed", "list-place", WHAT);
    return null;
  }
  return { left: Math.min(500, Math.max(-100, roundPoints(spacing.left / 20 - outer))), hang: Math.min(300, roundPoints(-spacing.first / 20)), ...(list.type === "bulletList" ? { mark: listed.mark ?? "disc" } : listed.form ? { form: listed.form } : {}) };
}
