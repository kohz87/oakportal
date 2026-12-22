import type { Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { addNote } from "./add-note";
import type { Converter, ListRef, WordStyle } from "./convert-types";

// The automatic list a Word paragraph is in, with the number Word gives it (it counts on through text between the items), or null. Counting
// uses the file as written, before any condition removes a line.
export function listRefOf(cx: Converter, properties: Element | undefined, style: WordStyle | undefined): ListRef | null {
  const own = childNamed(properties, "w:numPr");
  const list = childNamed(own, "w:numId")?.attribs["w:val"] ?? style?.numbering?.list;
  const level = Math.min(8, Math.max(0, Number(childNamed(own, "w:ilvl")?.attribs["w:val"] ?? style?.numbering?.level ?? 0) || 0));
  const pattern = list && list !== "0" ? cx.numbering.get(list)?.[level] : undefined;
  if (!list || !pattern || pattern.format === "none") return null;
  if (pattern.format === "bullet") return { list, ordered: false, level, number: 0 };
  const counts = cx.counters.get(list) ?? [];
  counts[level] = (counts[level] ?? pattern.start - 1) + 1;
  counts.length = level + 1;
  cx.counters.set(list, counts);
  if (pattern.format !== "decimal" || pattern.text !== "%" + (level + 1) + ".") {
    addNote(cx, "changed", "number-style", "Word numbers this list in its own way (" + (pattern.text.replace(/%\d/g, "1") || pattern.format) + "). It is numbered 1., 2., 3. now.");
  }
  return { list, ordered: true, level, number: counts[level]! };
}
