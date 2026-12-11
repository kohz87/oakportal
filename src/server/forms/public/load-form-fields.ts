import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isIdNumberField } from "@/server/forms/is-id-number-field";
import { readFieldOptions } from "@/server/forms/field-options";
import { isAnswerRequired } from "@/server/forms/is-answer-required";
import type { PublicFormField } from "./public-form-view";
import { readFaqBlock } from "./read-faq-block";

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
      validation: true,
    },
  });
  return rows.map((row) => {
    const faq = readFaqBlock(row);
    // A paragraph's entries are FAQ items, not choices.
    const entries = row.type === "PARAGRAPH" ? [] : readFieldOptions(row.options).entries;
    return {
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
      condition: row.condition,
      inputType: row.inputType,
      options: entries.map((entry) => ({
        value: entry.value,
        label: entry.label,
        ...(entry.defaultSelected ? { defaultSelected: true } : {}),
        ...(entry.requiredSelected ? { requiredSelected: true } : {}),
      })),
      ...(faq ? { faq } : {}),
    };
  });
}
