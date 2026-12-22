import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { OAK_FIELD, OAK_SIGNATURE, type FieldAttrs, type SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// Every field these blocks print, in order: the live fields, and those in what a signature block says its person signs as, which are written
// there as {{key}}. ofRole says whose such a field is; without it, nobody's.
export function listFieldAttrs(nodes: readonly TiptapNode[], ofRole: (key: string) => FieldAttrs = (key) => ({ key, person: null })): FieldAttrs[] {
  return nodes.flatMap((node) => {
    if (node.type === OAK_FIELD) return [node.attrs as FieldAttrs];
    if (node.type === OAK_SIGNATURE) return [...(node.attrs as SignatureAttrs).role.matchAll(FIELD_TOKEN)].map((match) => ofRole(match[1]!));
    return listFieldAttrs(node.content ?? [], ofRole);
  });
}
