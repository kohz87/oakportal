import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { OAK_REF } from "./oak-node-schemas";

// The section id of every reference under a node, one entry for each.
export function listRefs(node: TiptapNode): string[] {
  if (node.type === OAK_REF) return [String(node.attrs?.sectionId ?? "")];
  return (node.content ?? []).flatMap(listRefs);
}
