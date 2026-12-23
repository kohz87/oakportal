import { extractPlaceholders } from "@/lib/templates/extract-placeholders";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { fieldLookOf } from "./field-look-of";
import type { FieldLook } from "./field-look-types";

// How a stored template prints each of its fields: every look its places have, null for a place without one. A key that is not here stands in a standard clause or a rule.
export function fieldLooksByKey(contentJson: unknown): Map<string, (FieldLook | null)[]> {
  const found = new Map<string, (FieldLook | null)[]>();
  const walk = (node: TiptapNode): void => {
    const look = fieldLookOf(node.marks);
    for (const { type, key } of node.type === "text" ? extractPlaceholders(node.text ?? "") : []) {
      const looks = found.get(key) ?? [];
      if (type === "field" && !looks.some((one) => JSON.stringify(one) === JSON.stringify(look))) found.set(key, [...looks, look]);
    }
    node.content?.forEach(walk);
  };
  if (isTiptapNode(contentJson)) walk(contentJson);
  return found;
}
