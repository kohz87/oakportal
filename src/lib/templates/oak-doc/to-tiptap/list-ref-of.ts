import type { Element } from "domhandler";
import { addNote } from "./add-note";
import type { Converter, ListRef, WordStyle } from "./convert-types";
import { listFormOf } from "./list-form-of";
import { listLevelOf } from "./list-level-of";

// The automatic list a Word paragraph is in, with the number Word gives it (it counts on through text between the items, and from one list to
// the next of the same definition), or null. Counting uses the file as written, before any condition removes a line. A heading counts too, so
// what is under it starts again, but it cannot be in a list here: the report says which number it had.
export function listRefOf(cx: Converter, properties: Element | undefined, style: WordStyle | undefined, heading: boolean): ListRef | null {
  const named = listLevelOf(cx, properties, style);
  if (!named) return null;
  const { list, level, levels, pattern } = named;
  if (!pattern) {
    addNote(cx, "missing", "list-unknown", "Word may number this text by itself, in a way that could not be read. Any number or bullet in front of it is gone.");
    return null;
  }
  if (pattern.format === "none") return null;
  if (pattern.format === "bullet") return heading ? null : { list, ordered: false, level, number: 0 };
  const counts = cx.counters.get(pattern.counter) ?? [];
  const first = pattern.restart && !cx.restarted.has(list + "|" + level);
  if (first) cx.restarted.add(list + "|" + level);
  counts[level] = (first ? pattern.start - 1 : (counts[level] ?? pattern.start - 1)) + 1;
  counts.length = level + 1;
  // A list that begins with a point under a point counts the one that is not there, so the next one is 2.
  for (let above = 0; above < level; above++) {
    if (counts[above] !== undefined) continue;
    counts[above] = levels[above]?.start ?? 1;
    if (!heading && levels[above]?.format !== "bullet") addNote(cx, "changed", "number-style", "This numbered list begins with a point under a point. Check its numbers against the Word file.");
  }
  cx.counters.set(pattern.counter, counts);
  if (heading) {
    // Letters and Roman numerals are not worked out; their number is not quoted.
    const plain = levels.slice(0, level + 1).every((one) => one?.format === "decimal");
    const number = pattern.text.replace(/%(\d)/g, (_part, depth: string) => String(counts[Number(depth) - 1] ?? levels[Number(depth) - 1]?.start ?? 1)).trim();
    addNote(cx, "missing", "heading-number", "Word numbered this heading by itself" + (plain && number ? " (" + number + ")" : "") + ". The number is gone. Type it, or number the section, and check any text that refers to it.");
    return null;
  }
  if (!listFormOf(pattern, level)) {
    addNote(cx, "changed", "number-style", "Word numbers this list in its own way (" + (pattern.text.replace(/%\d/g, "1") || pattern.format) + "). It is numbered 1., 2., 3. now.", undefined, pattern.format);
  }
  return { list, ordered: true, level, number: counts[level]!, form: pattern.format + " " + pattern.text };
}
