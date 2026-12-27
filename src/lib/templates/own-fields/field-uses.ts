import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { expandWording } from "@/lib/templates/library/expand-wording";
import type { PartialMap } from "@/lib/templates/render-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// In how many places a text prints a field, also in the wording of the library's sections in it and in who signs. A place in a part that prints for each person is one.
export function fieldUses(doc: TiptapNode, words: PartialMap, key: string): number {
  const count = (node: TiptapNode): number => {
    const says = [node.text, node.attrs?.role].filter((one) => typeof one === "string");
    const here = says.flatMap((one) => [...one.matchAll(FIELD_TOKEN)]).filter((match) => match[1] === key).length;
    return here + expandWording(node.content ?? [], words).reduce((sum, one) => sum + count(one), 0);
  };
  return count(doc);
}
