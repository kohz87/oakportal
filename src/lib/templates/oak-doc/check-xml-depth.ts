import { ValidationError } from "@/lib/errors";

export const MAX_XML_DEPTH = 1000;

// Refuses a Word XML part nested more than 1,000 elements deep, counting tags in the raw text (no parsing), so a file built to
// overflow the stack of anything that walks the tree is stopped first. A closing tag nobody opened closes nothing, as in the parser. It goes through the
// text once, looking for each "<" and ">" by itself: a pattern for a whole tag takes hours on a small file with many "<" and no ">".
export function checkXmlDepth(xml: string): void {
  const open: string[] = [];
  const counts = new Map<string, number>();
  let end = -1;
  for (let at = xml.indexOf("<"); at !== -1; at = xml.indexOf("<", at + 1)) {
    if (end < at) end = xml.indexOf(">", at);
    if (end === -1) return;
    const closes = xml[at + 1] === "/";
    if (!closes && !/[A-Za-z_]/.test(xml[at + 1]!)) continue;
    const tag = xml.slice(at + (closes ? 2 : 1), end);
    const name = /^[^\s/]*/.exec(tag)![0];
    if (closes) {
      while (counts.get(name)) {
        const last = open.pop()!;
        counts.set(last, counts.get(last)! - 1);
        if (last === name) break;
      }
    } else if (!tag.endsWith("/")) {
      counts.set(name, (counts.get(name) ?? 0) + 1);
      if (open.push(name) > MAX_XML_DEPTH) throw new ValidationError("This Word file is too complex to read.");
    }
    at = end;
  }
}
