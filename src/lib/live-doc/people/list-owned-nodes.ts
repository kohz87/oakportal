import { OAK_FIELD, OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";
import type { PersonRef } from "@/lib/live-doc/make-live-people";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// Whom of a list the fields and signature blocks under a node belong to, one entry for each that belongs to somebody.
export function listOwnedNodes(node: TiptapNode): PersonRef[] {
  if (node.type !== OAK_FIELD && node.type !== OAK_SIGNATURE) return (node.content ?? []).flatMap(listOwnedNodes);
  const person = node.attrs?.person as PersonRef | null | undefined;
  return person ? [person] : [];
}
