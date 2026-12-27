import { blockLine } from "../block-line";
import { collectTextBlocks } from "../collect-text-blocks";
import { LINK_CODE, PARTIAL_LINE } from "../placeholder-token";
import { isSectionNode } from "../sections/is-section-node";
import type { TiptapNode } from "../tiptap-types";

// name: what it links, as it is written there. section: the title of the section it stands in, null outside sections. alone: it has a line of its own, and can't print for the way it is written. typed: it was typed as an answer.
export type StrayLink = { name: string; section: string | null; alone: boolean; typed: boolean };

// The links to sections of the library ({{> name}}) that can't print, because they stand among other words, in a heading, a list or a table, or name nothing a section can be called. Only a line of its own at the top of
// a text or of a section gives way to the words it links (expand-blocks.ts).
export function strayLinks(doc: TiptapNode): StrayLink[] {
  const within = (blocks: readonly TiptapNode[], section: string | null): StrayLink[] =>
    blocks.flatMap((block) => {
      if (isSectionNode(block)) return within(block.content ?? [], block.attrs.title);
      const line = blockLine(block);
      if (PARTIAL_LINE.test(line)) return [];
      return collectTextBlocks(block).flatMap((text) => [...text.matchAll(LINK_CODE)].map(([code, name]) => ({ name: name!.trim(), section, alone: code === line, typed: !code.startsWith("{{") })));
    });
  return within(doc.content ?? [], null);
}
