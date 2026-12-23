import { blockLookOf } from "@/lib/templates/block-look/block-look-of";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// Whether the only paragraph of a section is what is left when somebody took its text away, which prints nothing. A line drawn over or under it is a place to sign, and room that is there on purpose says so: both stay.
export function isEmptiedLine(node: TiptapNode): boolean {
  const own = blockLookOf(node);
  return node.type === "paragraph" && !node.content?.length && !(own?.kind === "paragraph" && (own.look.room || own.look.over || own.look.under));
}
