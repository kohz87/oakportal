import { nameStrayLinks } from "@/lib/templates/gone/name-stray-links";
import { blockLine } from "@/lib/templates/block-line";
import { PARTIAL_LINE } from "@/lib/templates/placeholder-token";
import { readLetter } from "@/lib/templates/letter/read-letter";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// What stands for a section that is not in the library any more.
export const MISSING_WORDING = "This section is no longer in the library. Remove it, or write its words in a section of your own.";

// Blocks with the wording of the library in the place of each link line ({{> name}}), as a template prints them. Every block is an object of its own, so that each place can have its own number.
export function expandWording(blocks: readonly TiptapNode[], words: ReadonlyMap<string, TiptapNode>, stack: readonly string[] = []): TiptapNode[] {
  return blocks.flatMap((block): TiptapNode[] => {
    const name = PARTIAL_LINE.exec(blockLine(block))?.[1];
    if (name === undefined) return [stack.length === 0 ? block : structuredClone(nameStrayLinks(block))];
    const wording = stack.includes(name) ? undefined : words.get(name);
    if (!wording) return [{ type: "paragraph", content: [{ type: "text", text: MISSING_WORDING }] }];
    return expandWording(readLetter(wording).content ?? [], words, [...stack, name]);
  });
}
