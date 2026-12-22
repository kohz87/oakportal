import { OAK_FIELD, OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// What a line says, whoever of a list it is about and however it looks: its words, with a mark for each field and signature block. Two lines with
// the same words were made alike, so a line whose words nothing was made with holds words somebody typed.
export function lineWords(node: TiptapNode): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === OAK_SIGNATURE) return "\u0000sign\u0000";
  if (node.type === OAK_FIELD) {
    const { key, person } = node.attrs as { key: string; person: { list: string } | null };
    return "\u0000" + JSON.stringify([key, person?.list ?? null]) + "\u0000";
  }
  return (node.content ?? []).map(lineWords).join(node.content?.some((child) => child.type === "text" || child.type === OAK_FIELD) ? "" : "\n");
}
