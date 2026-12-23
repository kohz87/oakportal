import { Extension } from "@tiptap/core";
import { BLOCK_LOOK_KINDS } from "@/lib/templates/block-look/block-look-kinds";
import { BLOCK_LOOK_SCHEMAS } from "@/lib/templates/block-look/block-look-schemas";
import type { BlockLook } from "@/lib/templates/block-look/block-look-types";
import { lookStyle } from "@/lib/templates/block-look/look-style";
import { splitLookStyle } from "@/lib/templates/block-look/split-look-style";

// The spacing and lines a paragraph, table or cell has of its own (block-look), in every editor, drawn as they print. Only a page's own marker is read: spacing that is
// pasted from somewhere else counts as none.
export const BlockLookAttribute = Extension.create({
  name: "blockLook",
  addGlobalAttributes() {
    return Object.entries(BLOCK_LOOK_KINDS).map(([type, kind]) => ({
      types: [type],
      attributes: {
        look: {
          default: null,
          parseHTML: (element: HTMLElement) => {
            const { look } = splitLookStyle(element.getAttribute("style") ?? "");
            return look?.kind === kind ? look.look : null;
          },
          renderHTML: ({ look }: Record<string, unknown>) => {
            const { data } = BLOCK_LOOK_SCHEMAS[kind].safeParse(look);
            return data ? { style: lookStyle({ kind, look: data } as BlockLook) } : {};
          },
        },
      },
    }));
  },
});
