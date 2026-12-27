import { inferFieldType } from "@/lib/templates/fields/infer-field-type";
import { OPTION_TYPES, type FieldSpec } from "@/lib/templates/fields/field-spec";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import type { FieldDefinition } from "./field-definition-schema";

// A field that a text asks for without having made it, as if it was made there: with what is known of it (spec), else what its key says. So it can be renamed and changed like any other.
export function specDefinition(key: string, spec: FieldSpec | undefined): FieldDefinition {
  const label = (spec?.label ?? ruleFieldLabel(key.replace(/^item\./, ""))).slice(0, 200);
  const type = spec?.type ?? inferFieldType(key, label);
  return { key, label, type, ...(spec && OPTION_TYPES.includes(type) && spec.choices.length > 0 ? { options: spec.choices } : {}), ...(spec?.help ? { help: spec.help } : {}), ...(spec?.usual ? { usual: spec.usual } : {}), ...(spec?.optional ? { optional: true as const } : {}) };
}
