import type { Transaction } from "@tiptap/pm/state";
import type { FieldDefinition } from "@/lib/templates/own-fields/field-definition-schema";
import { readDefinitions } from "@/lib/templates/own-fields/read-definitions";

// The same step, with these fields made in the text too. One it has already stays as it is.
export function addFields(tr: Transaction | null, fields: readonly FieldDefinition[]): Transaction | null {
  const known = tr ? readDefinitions(tr.doc) : [];
  const more = [...new Map(fields.map((field) => [field.key, field])).values()].filter(({ key }) => !known.some((one) => one.key === key));
  return tr && more.length > 0 ? tr.setDocAttribute("fields", [...known, ...more]) : tr;
}
