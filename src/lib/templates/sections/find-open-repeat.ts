import { blockLine } from "@/lib/templates/block-line";
import { EACH_CLOSE_LINE, EACH_OPEN_LINE } from "@/lib/templates/placeholder-token";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { listPieces } from "./list-pieces";
import { sectionLabel } from "./section-label";

// Why a repeat ({{#each ...}} to {{/each}}) of a sectioned template is not whole inside one section, or null. The message names the place:
// a section can be switched off on its own, so a repeat may never start in one and end in another.
export function findOpenRepeat(doc: TiptapNode): string | null {
  for (const { section, blocks } of listPieces(doc)) {
    const place = section ? "In the section “" + sectionLabel(section.attrs.title) + "”" : "In the text outside the sections";
    const open: string[] = [];
    for (const line of blocks.map(blockLine)) {
      if (EACH_OPEN_LINE.test(line)) open.push(line);
      else if (EACH_CLOSE_LINE.test(line) && open.pop() === undefined) {
        return place + ", {{/each}} ends a repeat that does not start there. A repeat must start and end in the same section.";
      }
    }
    const last = open.at(-1);
    if (last) return place + ", the repeat " + last + " does not end. A repeat must start and end in the same section.";
  }
  return null;
}
