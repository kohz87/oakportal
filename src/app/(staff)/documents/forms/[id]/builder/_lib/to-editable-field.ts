import type { FormField } from "@/generated/prisma/client";
import { readFieldOptions } from "@/server/forms/field-options";
import { parseFieldCondition } from "@/server/forms/parse-field-condition";
import type { EditableField } from "../_components/FieldGeneralForm";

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
  };
}
