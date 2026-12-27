import type { LiveDocument } from "@/lib/live-doc/live-document";
import { printedText } from "./printed-text";

// Whether two readings of a document print the same. What a document only holds, such as everybody on record for "Add person", a value no place of its text shows or a section that is off, is no difference anybody can see.
export function sameShown(a: LiveDocument, b: LiveDocument): boolean {
  return a === b || printedText(a) === printedText(b);
}
