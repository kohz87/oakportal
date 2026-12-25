import { fieldLookOf } from "@/lib/templates/field-look/field-look-of";
import { FIELD_LOOK } from "@/lib/templates/field-look/field-look-types";
import { printFieldLook } from "@/lib/templates/field-look/print-field-look";
import { OAK_FIELD } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// Text of a live document with these fields, by their keys, as plain words in the letters each asks for. Other fields stay fields.
export function writeOutFields(node: TiptapNode, values: Readonly<Record<string, string>>): TiptapNode[] {
  if (node.type !== OAK_FIELD) return [node.content ? { ...node, content: node.content.flatMap((one) => writeOutFields(one, values)) } : node];
  const key = node.attrs!.key as string;
  if (!Object.hasOwn(values, key)) return [node];
  const marks = node.marks?.filter((mark) => mark.type !== FIELD_LOOK);
  const lines = printFieldLook(values[key]!, fieldLookOf(node.marks)).split("\n");
  return lines.flatMap((text, at) => [...(at > 0 ? [{ type: "hardBreak" }] : []), ...(text === "" ? [] : [{ type: "text", text, ...(marks?.length ? { marks } : {}) }])]);
}
