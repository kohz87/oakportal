import type { FormField } from "@/generated/prisma/client";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { isIdNumberField } from "@/server/forms/is-id-number-field";
import { isPageBoundary } from "@/server/forms/is-page-boundary";
import { viewHiddenKeys } from "@/server/forms/rules/view-hidden-keys";
import type { AskedQuestion } from "./asked-question";
import { keptChoices } from "./kept-choices";
import { WORDING_RULE_KEYS } from "./wording-rule-keys";

// The questions of a form as this response was asked them, to be stored with it. Pass the fields with the choices of their lists filled in and
// the answers as they are stored. Left out: a question its rule hid and that has no answer (it was not asked), and a text block the PDF does
// not print. No answer and no default value is copied.
export function buildAskedQuestions(fields: readonly FormField[], answers: Record<string, unknown>): { v: 1; questions: AskedQuestion[] } {
  const hidden = viewHiddenKeys(fields, answers);
  const questions: AskedQuestion[] = [];
  for (const field of fields) {
    if (hidden.has(field.key) && !isPageBoundary(field)) continue;
    const isBlock = field.type === "PARAGRAPH" || field.type === "HTML";
    if (isBlock && !readFieldValidation(field.validation).infoShowInPdf) continue;
    const stored = asJsonRecord(field.validation);
    const rules = Object.fromEntries(WORDING_RULE_KEYS.filter((key) => stored[key] !== undefined && stored[key] !== null).map((key) => [key, stored[key]]));
    const kept = keptChoices(field.key, readFieldOptions(field.options), answers);
    questions.push({
      key: field.key,
      type: field.type,
      label: field.label,
      ...(field.inputType ? { inputType: field.inputType } : {}),
      ...((isBlock || field.type === "PAGE_BREAK") && field.subtext ? { subtext: field.subtext } : {}),
      ...(kept.choices.length > 0 ? { choices: kept.choices } : {}),
      ...(kept.leftOut > 0 ? { choicesLeftOut: kept.leftOut } : {}),
      ...(Object.keys(rules).length > 0 ? { rules } : {}),
      ...(isIdNumberField(field) ? { idNumber: true as const } : {}),
    });
  }
  return { v: 1, questions };
}
