import type { PartialMap } from "@/lib/templates/render-types";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { listPrintedBlocks } from "@/lib/templates/sections/list-printed-blocks";
import { REPEAT_ITEM_NAMES } from "@/lib/templates/sections/repeat-item-names";
import { templateFieldRefs } from "@/lib/templates/template-field-refs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The fields about its own person that a repeated section prints ("director.address", "item.shares"), standard clauses included.
export function personFieldUses(section: SectionAttrs, blocks: readonly TiptapNode[], partials: PartialMap): string[] {
  if (!section.repeat) return [];
  const names = REPEAT_ITEM_NAMES[section.repeat];
  const keys = listPrintedBlocks(blocks, partials).flatMap(({ node, aliases }) => templateFieldRefs(node, aliases).map((ref) => ref.key));
  return [...new Set(keys)].filter((key) => names.includes(key.split(".")[0] ?? ""));
}
