import { blockLine } from "@/lib/templates/block-line";
import { isBlankBlock } from "@/lib/templates/is-blank-block";
import { sectionClause } from "@/lib/templates/sections/section-clause";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The reference name of the library section whose wording a section of a template follows, or null when it has words of its own. headingOf gives the heading of a library
// section by its reference name: library-section-node.ts writes it above the link, so that very line is not the template's own.
export function libraryLink(section: TiptapNode, headingOf: (name: string) => string | null = () => null): string | null {
  const blocks = (section.content ?? []).filter((block) => !isBlankBlock(block));
  if (blocks.length !== 2) return sectionClause(section);
  const name = sectionClause({ type: "doc", content: [blocks[1]!] });
  const heading = name === null ? null : headingOf(name);
  return heading !== null && blockLine(blocks[0]!) === heading ? name : null;
}
