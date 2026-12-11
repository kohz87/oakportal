import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isIdNumberField } from "@/server/forms/is-id-number-field";
import { parseFieldCondition } from "@/server/forms/parse-field-condition";
import { readFieldOptions } from "@/server/forms/field-options";
import { isAnswerRequired } from "@/server/forms/is-answer-required";
import type { PublicFormField } from "./public-form-view";

// The questions of a form in display order, as the public page and the answer handling need them.
export async function loadFormFields(ctx: Ctx, formId: string): Promise<PublicFormField[]> {
  const rows = await getScopedDb(ctx).formField.findMany({
    where: { formId },
    orderBy: { position: "asc" },
    select: {
      id: true,
      key: true,
      type: true,
      label: true,
      helpText: true,
      placeholder: true,
      isRequired: true,
      hideLabel: true,
      isReadOnly: true,
      options: true,
      condition: true,
      inputType: true,
    },
  });
  return rows.map((row) => ({
    id: row.id,
    key: row.key,
    type: row.type,
    label: row.label,
    helpText: row.helpText,
    placeholder: row.placeholder,
    isRequired: isAnswerRequired(row),
    hideLabel: row.hideLabel,
    isReadOnly: row.isReadOnly,
    isIdNumber: isIdNumberField(row),
    condition: parseFieldCondition(row.condition),
    inputType: row.inputType,
    options: readFieldOptions(row.options).choices.map((choice) => ({ value: choice, label: choice })),
  }));
}
