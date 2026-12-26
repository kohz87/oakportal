import { FIELD_LOOK } from "@/lib/templates/field-look/field-look-types";
import { fieldLookOf } from "@/lib/templates/field-look/field-look-of";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The field printing its date in this pattern ("d", "MMMM"), and all else about it as it was.
export function withDatePattern(node: TiptapNode, date: string): TiptapNode {
  const look = fieldLookOf(node.marks);
  return { ...node, marks: [...(node.marks ?? []).filter((mark) => mark.type !== FIELD_LOOK), { type: FIELD_LOOK, attrs: { date, letterCase: look?.letterCase ?? null, paragraphs: look?.paragraphs ?? false } }] };
}
