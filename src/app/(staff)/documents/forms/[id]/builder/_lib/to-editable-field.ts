import type { FormField } from "@/generated/prisma/client";
import { readFieldOptions } from "@/server/forms/field-options";
import { hasUnsupportedCondition } from "@/server/forms/has-unsupported-condition";
import { parseFieldCondition } from "@/server/forms/parse-field-condition";
import type { EditableField } from "./editable-field";

// The builder's view of one question: its options and condition read out of their Json columns.
export function toEditableField(field: FormField): EditableField {
  const options = readFieldOptions(field.options);
  return {
    id: field.id,
    key: field.key,
    label: field.label,
    type: field.type,
    isRequired: field.isRequired,
    choices: options.choices,
    mapTo: options.mapTo,
    presetId: options.presetId,
    condition: parseFieldCondition(field.condition),
    inputType: field.inputType,
    conditionUnsupported: hasUnsupportedCondition(field.condition),
  };
}
