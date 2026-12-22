import type { Node as ProseNode } from "@tiptap/pm/model";
import { OAK_SECTION, OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";

// The ids of the signature blocks of each section, and where each block stands.
export function signaturesBySection(doc: ProseNode): Map<string, { pos: number; id: string | null }[]> {
  const found = new Map<string, { pos: number; id: string | null }[]>();
  let section = "";
  doc.descendants((node, pos, parent) => {
    if (parent === doc) section = node.type.name === OAK_SECTION ? String(node.attrs.id) : "";
    if (!found.has(section)) found.set(section, []);
    if (node.type.name === OAK_SIGNATURE) found.get(section)!.push({ pos, id: node.attrs.id as string | null });
  });
  return found;
}
