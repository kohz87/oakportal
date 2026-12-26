import type { Node as ProseNode } from "@tiptap/pm/model";
import { blockLine } from "@/lib/templates/block-line";
import { expandWording } from "@/lib/templates/library/expand-wording";
import { PARTIAL_LINE } from "@/lib/templates/placeholder-token";
import { listPieces } from "@/lib/templates/sections/list-pieces";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { drawNumbers, type EditorNumbers } from "./draw-numbers";

// wordings: what each line that stands for wording of the library prints, in the order of those lines (link-lines.ts).
export type TemplateNumbers = EditorNumbers & { wordings: TiptapNode[][] };

const seen = new WeakMap<ProseNode, { words: ReadonlyMap<string, TiptapNode>; found: TemplateNumbers }>();

// The numbers of a template in its editor: 1 to n over the sections that are on at the start, with the wording of the library in its place, as they print. One that is off has none. Worked out
// once for each state of the text.
export function templateNumbers(doc: ProseNode, words: ReadonlyMap<string, TiptapNode>): TemplateNumbers {
  const known = seen.get(doc);
  if (known?.words === words) return known.found;
  const json = doc.toJSON() as TiptapNode;
  const wordings: TiptapNode[][] = [];
  const parts = listPieces(json).map(({ section, blocks }) => ({
    id: section?.attrs.id ?? null,
    numbered: section?.attrs.numbered === true && section.attrs.use !== "off",
    numberStop: section?.attrs.numberStop,
    blocks: blocks.flatMap((block) => {
      if (!PARTIAL_LINE.test(blockLine(block))) return [block];
      const wording = expandWording([block], words);
      wordings.push(wording);
      return wording;
    }),
  }));
  const found = { ...drawNumbers(doc, json, parts), wordings };
  seen.set(doc, { words, found });
  return found;
}
