import { listPieces } from "@/lib/templates/sections/list-pieces";
import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { listFieldAttrs } from "./list-field-attrs";
import type { LiveDocument } from "./live-document";
import { roleField } from "./role-field";

// Every place of the text that shows a field, in order, signature blocks included. A section that is off is not in the text.
export function listLiveFields({ doc, state }: LiveDocument): FieldAttrs[] {
  return listPieces(doc).flatMap(({ section, blocks }) => listFieldAttrs(blocks, (key) => roleField(state, section?.attrs.id ?? null, key)));
}
