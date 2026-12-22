import { listFieldNodes } from "@/lib/live-doc/list-field-nodes";
import { sameJson } from "@/lib/live-doc/same-json";
import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// How many times the text shows this field, of the same person when it is a listed person's.
export function countFieldPlaces(doc: TiptapNode, { key, person }: FieldAttrs): number {
  return listFieldNodes(doc).filter((node) => node.attrs?.key === key && sameJson(node.attrs.person ?? null, person)).length;
}
