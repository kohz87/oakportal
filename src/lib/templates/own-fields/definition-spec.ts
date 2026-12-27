import { OPTION_TYPES, type FieldSpec } from "@/lib/templates/fields/field-spec";
import { parseFieldChoices } from "@/lib/templates/fields/parse-field-choices";
import type { FieldDefinition } from "./field-definition-schema";

// A field made in a text as every box and check takes it.
export function definitionSpec({ key, label, type, options, help, usual, optional }: FieldDefinition): FieldSpec {
  return { key, label, type, choices: OPTION_TYPES.includes(type) ? parseFieldChoices(options) : [], source: "set", own: true, ...(help ? { help } : {}), ...(usual ? { usual } : {}), ...(optional ? { optional } : {}) };
}
