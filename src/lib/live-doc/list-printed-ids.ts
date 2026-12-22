import { REPEAT_BLOCKS } from "@/lib/templates/placeholder-catalogue";
import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { listFieldNodes } from "./list-field-nodes";
import type { LiveDocument } from "./live-document";
import { readLiveField } from "./read-live-field";

// The ID numbers the text prints: whose each one is, and the field's name as the audit gives it ("officer.idNumber"). A section that is off
// is not in the text, so its numbers are never read.
export function listPrintedIds({ doc, state }: LiveDocument): { idKey: string; field: string }[] {
  return listFieldNodes(doc).flatMap((node) => {
    const attrs = node.attrs as FieldAttrs;
    const idKey = readLiveField(state, attrs)?.idKey;
    const { key, person } = attrs;
    const alias = person && (REPEAT_BLOCKS.find((block) => block.list === person.list)?.alias ?? person.list);
    return idKey ? [{ idKey, field: alias ? alias + "." + key : key }] : [];
  });
}
