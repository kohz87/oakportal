import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isIdNumberField } from "@/server/forms/is-id-number-field";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { resolvePresetOptions } from "@/server/forms/resolve-preset-options";
import { isAnswerRequired } from "@/server/forms/is-answer-required";
import type { PublicFormField } from "./public-form-view";
import { readLayoutWidth } from "@/server/forms/layout-width";
import { readFaqBlock } from "./read-faq-block";
import { readFieldHint } from "./read-field-hint";
import { readFieldTooltip } from "./read-field-tooltip";
import { readInfoBlock } from "./read-info-block";
import { toChoiceSettings } from "./to-choice-settings";
import { toPublicOptions } from "./to-public-options";

const CHOICE_TYPES: readonly string[] = ["SINGLE_CHOICE", "MULTIPLE_CHOICE", "DROPDOWN"];

// The questions of a form in display order, as the public page and the answer handling need them.
export async function loadFormFields(ctx: Ctx, formId: string): Promise<PublicFormField[]> {
  const stored = await getScopedDb(ctx).formField.findMany({
    where: { formId },
    orderBy: { position: "asc" },
    select: {
      id: true,
      key: true,
      type: true,
      label: true,
      helpText: true,
      subtext: true,
      placeholder: true,
      isRequired: true,
      hideLabel: true,
      isReadOnly: true,
      options: true,
      optionPresetId: true,
      condition: true,
      inputType: true,
      validation: true,
      layoutWidth: true,
    },
  });
  // A question linked to a list shows the list's choices; nothing is written.
  const rows = await resolvePresetOptions(ctx, stored);
  return rows.map((row) => {
    const faq = readFaqBlock(row);
    const hint = readFieldHint(row);
    const tooltip = readFieldTooltip(row);
    const info = readInfoBlock(row);
    // Help text is shown only as a tooltip, and only when the question's tooltip is on (as Oakcloud did): staff are told when it is hidden.
    const helpTextHidden = info === null && tooltip === null && (row.helpText ?? "").trim() !== "";
    // A paragraph's entries are FAQ items, not choices.
    const entries = row.type === "PARAGRAPH" ? [] : readFieldOptions(row.options);
    const isChoice = CHOICE_TYPES.includes(row.type);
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
      validation: readFieldValidation(row.validation),
      layoutWidth: readLayoutWidth(row.layoutWidth),
      options: toPublicOptions(entries),
      ...(isChoice ? { choice: toChoiceSettings(readFieldValidation(row.validation)) } : {}),
      ...(faq ? { faq } : {}),
      ...(hint ? { hint } : {}),
      ...(tooltip ? { tooltip } : {}),
      ...(info ? { info } : {}),
      ...(helpTextHidden ? { helpTextHidden } : {}),
    };
  });
}
