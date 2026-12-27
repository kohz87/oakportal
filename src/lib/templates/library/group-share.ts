import { isBlankBlock } from "@/lib/templates/is-blank-block";
import { ownRule } from "@/lib/templates/sections/parts/own-rule";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { splitHeading } from "./split-heading";

// A numbered section whose words stand under its heading as a part for each person (nodes), as the library keeps it: the heading and the words. Or why it can't: the library has one heading, of one
// line, and one text for each section. The same answer on the screen and on the server.
export function groupShare([head, part, ...more]: readonly SectionNode[]): { header: string; body: NonNullable<SectionNode["content"]> } | { problem: string } {
  const [above, body] = [head?.content ?? [], part?.content ?? []];
  if (more.length > 0 || (part && ownRule(part.attrs))) return { problem: "What stands under its heading is in more than one part, which a section in the library can't have" };
  const { header, above: lines } = splitHeading([...above, ...body], head?.attrs.title ?? "");
  if (!part || header === null || !above.slice(lines.length).every(isBlankBlock) || lines.length > above.length) return { problem: "It has words of its own above those for each person, which a section in the library can't have" };
  return { header, body };
}
