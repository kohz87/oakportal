import { blockLine } from "@/lib/templates/block-line";
import { EACH_OPEN_LINE } from "@/lib/templates/placeholder-token";
import { REPEAT_BLOCKS } from "@/lib/templates/placeholder-catalogue";
import type { PartialMap } from "@/lib/templates/render-types";
import type { FieldUse } from "@/lib/templates/sections/fields-by-section";
import { listPieces } from "@/lib/templates/sections/list-pieces";
import { listPrintedBlocks } from "@/lib/templates/sections/list-printed-blocks";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The company's lists a template goes through with {{#each officers as officer}}, and where, told the way its fields are. Everyone on
// the record is printed there: unlike a repeated section's list, nobody is picked for it.
export function listUses(doc: TiptapNode, partials: PartialMap): FieldUse[] {
  const uses = new Map<string, FieldUse>();
  for (const { section, blocks } of listPieces(doc)) {
    for (const { node } of listPrintedBlocks(blocks, partials)) {
      const key = EACH_OPEN_LINE.exec(blockLine(node))?.[1];
      if (!key || !REPEAT_BLOCKS.some((block) => block.list === key)) continue;
      const use = uses.get(key) ?? { key, sections: [], always: false, decides: [] };
      if (!section) use.always = true;
      else if (!use.sections.includes(section.attrs.id)) use.sections.push(section.attrs.id);
      uses.set(key, use);
    }
  }
  return [...uses.values()];
}
