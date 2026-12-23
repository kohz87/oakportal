import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { BLOCK_LOOK_KINDS } from "./block-look-kinds";
import { BLOCK_LOOK_SCHEMAS } from "./block-look-schemas";
import type { BlockLook } from "./block-look-types";

// The look a node has of its own, or null. One that is not valid counts as none.
export function blockLookOf(node: TiptapNode): BlockLook | null {
  const kind = Object.hasOwn(BLOCK_LOOK_KINDS, node.type) ? BLOCK_LOOK_KINDS[node.type]! : null;
  if (!kind || node.attrs?.look == null) return null;
  const { data } = BLOCK_LOOK_SCHEMAS[kind].safeParse(node.attrs.look);
  return data ? ({ kind, look: data } as BlockLook) : null;
}
