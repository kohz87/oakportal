import { OAK_FIELD } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { fieldLookOf } from "@/lib/templates/field-look/field-look-of";

// One field on a line: where it stands in the line's text, its key, and how its date prints when that is stored with it.
export type LineField = { key: string; from: number; to: number; date: string | null };

// The fields of one line, in a template as {{key}} text or in a made document as live fields, with the plain text between them. Anything else on the line stands as a break.
export function dateLineFields(content: readonly TiptapNode[]): { text: string; fields: LineField[] } {
  let text = "";
  const fields: LineField[] = [];
  for (const node of content) {
    const date = fieldLookOf(node.marks)?.date || null;
    if (node.type === "text") {
      for (const match of (node.text ?? "").matchAll(FIELD_TOKEN)) fields.push({ key: match[1]!, from: text.length + match.index, to: text.length + match.index + match[0].length, date });
      text += node.text ?? "";
    } else {
      if (node.type === OAK_FIELD && typeof node.attrs?.key === "string") fields.push({ key: node.attrs.key, from: text.length, to: text.length + 1, date });
      text += "\n";
    }
  }
  return { text, fields };
}
