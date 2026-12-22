import type { FormFieldType } from "@/generated/prisma/enums";
import { ValidationError } from "@/lib/errors";
import type { AnswerField } from "@/server/forms/answer-types";
import { validateFormAnswers } from "@/server/forms/validate-form-answers";
import type { PublicFormField } from "./public-form-view";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { applyUnpostedDefaults } from "./apply-unposted-defaults";
import { uploadLimits } from "./upload-limits";
import { uploadRejectedText } from "./upload-rejected-text";
import { publicOptionToChoice } from "./public-option-to-choice";
import { clearedIdMessage } from "./cleared-id-message";

// The questions a saved set of answers still gets wrong, with one plain line each, keyed by question key. Used to mark
// the fields when the page opens again after a submit that failed. Files kept on the draft count as answered. bad lists
// the questions the failed submit found wrong (already checked against the form's keys): one the validator does not
// flag on the saved answers (an ID number that was cleared, an answer that could not be kept) is still marked.
// The message is chosen by the server from the validator, never taken from the URL.
export function pageFieldErrors(
  fields: readonly PublicFormField[],
  answers: Record<string, unknown>,
  fileKeys: readonly string[],
  bad: readonly string[] = [],
  onlyBad = false,
): Record<string, string> {
  // An ID number is kept encrypted on the draft ({ masked, encrypted }) and merged back when the form is submitted, so a stored one counts as answered.
  const kept = new Set(fields.filter((field) => !bad.includes(field.key) && field.isIdNumber && typeof answers[field.key] === "object" && answers[field.key] !== null && "encrypted" in (answers[field.key] as object)).map((field) => field.key));
  const answerFields: AnswerField[] = fields.map((field) => ({
    key: field.key,
    type: field.type as FormFieldType,
    label: field.label,
    isRequired: field.isRequired,
    choices: field.options.map((option) => option.value),
    mapTo: null,
    isIdNumber: field.isIdNumber,
    condition: field.condition,
    inputType: field.inputType,
    isReadOnly: field.isReadOnly,
    validation: field.validation,
    ...(field.choice
      ? { choiceRules: { options: field.options.map(publicOptionToChoice), minSelected: field.choice.minSelected, allowCustom: field.choice.allowCustom } }
      : {}),
  }));
  // A hidden or read-only question counts with its default, as on submit.
  const stand: Record<string, unknown> = applyUnpostedDefaults(fields, { ...answers }, singaporeDayKey(new Date()));
  for (const key of fileKeys) stand[key] = ["kept-file"];
  const lines: Record<string, string> = {};
  try {
    validateFormAnswers(answerFields, stand, kept);
  } catch (err) {
    if (!(err instanceof ValidationError)) throw err;
    for (const [key, messages] of Object.entries(err.fieldErrors)) if (messages[0]) lines[key] = messages[0];
  }
  for (const key of bad) {
    const badField = fields.find((field) => field.key === key);
    const isId = badField?.isIdNumber === true;
    if (badField?.type === "FILE_UPLOAD") {
      const limits = uploadLimits(badField.validation);
      lines[key] = uploadRejectedText(limits) + (limits.multiple ? " You can add up to " + limits.maxFiles + " files here." : "");
      continue;
    }
    // A wrong ID was cleared, so the validator can only say "required"; the draft's marker says why it was refused.
    if (isId) lines[key] = clearedIdMessage(answers[key]) ?? "This ID number was not valid. Enter it again.";
    else if (!lines[key]) lines[key] = "Check this answer and enter it again.";
  }
  // After a save or an upload only the wrong questions are marked, not every empty required one.
  if (onlyBad) for (const key of Object.keys(lines)) if (!bad.includes(key)) delete lines[key];
  return lines;
}
