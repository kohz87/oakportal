import { ValidationError } from "@/lib/errors";

export const MAX_XML_DEPTH = 1000;
const TAG = /<(\/?)([A-Za-z_][^\s>/]*)[^>]*?(\/?)>/g;

// Refuses a Word XML part nested more than 1,000 elements deep, counting tags in the raw text (no parsing), so a file built to
// overflow the stack of anything that walks the tree is stopped first.
export function checkXmlDepth(xml: string): void {
  let depth = 0;
  for (const match of xml.matchAll(TAG)) {
    if (match[1] === "/") depth -= 1;
    else if (match[3] !== "/") depth += 1;
    if (depth > MAX_XML_DEPTH) throw new ValidationError("This Word file is too complex to read.");
  }
}
