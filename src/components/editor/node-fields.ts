import type { Node as ProseNode } from "@tiptap/pm/model";
import { listFieldAttrs } from "@/lib/live-doc/list-field-attrs";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { roleField } from "@/lib/live-doc/role-field";
import { OAK_FIELD, OAK_SECTION, OAK_SIGNATURE, type FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The fields the piece at this place of a live document shows: a live field its own, a signature block those in what its person signs as.
export function nodeFields(doc: ProseNode, pos: number): FieldAttrs[] {
  const node = doc.nodeAt(pos);
  if (!node || (node.type.name !== OAK_FIELD && node.type.name !== OAK_SIGNATURE)) return [];
  const top = doc.resolve(pos);
  const section = top.depth > 0 && top.node(1).type.name === OAK_SECTION ? String(top.node(1).attrs.id) : null;
  return listFieldAttrs([node.toJSON() as TiptapNode], (key) => roleField(doc.attrs.live as LiveState, section, key));
}
