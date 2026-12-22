import type { Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { isWordOn } from "./is-word-on";

const MARKS = { "w:b": "bold", "w:i": "italic", "w:u": "underline", "w:strike": "strike", "w:caps": "caps", "w:vanish": "vanish" };

// The marks a run has: those of its style, then what its own properties switch on or off. "caps" and "vanish" (hidden text) are not marks
// of the editor; the caller deals with them.
export function runMarks(properties: Element | undefined, inherited: ReadonlySet<string>): Set<string> {
  const marks = new Set(inherited);
  for (const [name, mark] of Object.entries(MARKS)) {
    const property = childNamed(properties, name);
    if (!property) continue;
    if (isWordOn(property)) marks.add(mark);
    else marks.delete(mark);
  }
  return marks;
}
