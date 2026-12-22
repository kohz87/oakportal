// What stands between a form and publishing, for the builder's readiness card and the publish check. Blockers stop publishing;
// warnings only advise. A form that publishes today still has no blockers unless it has a rule Oakportal cannot check, a
// choice problem that already blocks publishing, a required dropdown with an empty or missing list and no typed answers, or no question at all.
// Questions come with a linked list's choices already in options (resolvePresetOptions). Pure: no database.
import type { FormFieldType, FormStatus } from "@/generated/prisma/enums";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { readInputType } from "@/lib/forms/input-type";
import { isAnswerable } from "@/server/forms/answerable-types";
import { findPublishableChoiceProblems } from "@/server/forms/find-publishable-choice-problems";
import { formatFormOptionProblems } from "@/server/forms/format-form-option-problems";
import { MAX_UPLOAD_BYTES } from "@/lib/uploads/max-upload-bytes";
import { countNoun } from "@/lib/labels/count-noun";
import { listFieldOptionProblems } from "@/server/forms/list-field-option-problems";
import { hasUnsupportedCondition } from "@/server/forms/has-unsupported-condition";
import { plainLabel } from "@/server/forms/plain-label";
import type { Readiness, ReadinessItem } from "@/server/forms/readiness-types";

export function listPublishReadiness(input: {
  status: FormStatus;
  questions: {
    id: string;
    label: string | null;
    key: string;
    type: FormFieldType;
    inputType: string | null;
    options: unknown;
    condition: unknown;
    validation: unknown;
    isRequired: boolean;
    isReadOnly?: boolean;
    /** The list a choice question is linked to, or null. */
    optionPresetId: string | null;
    hint?: string | null;
    placeholder?: string | null;
  }[];
  settings: unknown;
}): Readiness {
  const { status, questions, settings } = input;
  const blockers: ReadinessItem[] = [];
  const warnings: ReadinessItem[] = [];
  if (questions.length === 0) {
    return { blockers: [{ message: "Add at least one question before publishing." }], warnings };
  }

  const hasText = (text: string | null | undefined): boolean => typeof text === "string" && text.trim() !== "";
  const nameOf = (question: { label: string | null }): string => plainLabel(question.label);
  const isEmailQuestion = (question: { label: string | null; inputType: string | null }): boolean =>
    readInputType(question.inputType) === "email" || /email/i.test(question.label ?? "");
  const namesOf = (names: readonly string[]): string => names.slice(0, 3).join(", ") + (names.length > 3 ? " and " + (names.length - 3) + " more" : "");

  // Blockers: rules that cannot be checked (one line for all of them, as the publish refusal always said), and (for a form not
  // yet published) the two choice problems publishing refuses.
  const keys = new Set(questions.map((question) => question.key));
  const unchecked = questions.filter((question) => hasUnsupportedCondition(question.condition, keys));
  if (unchecked.length > 0) {
    const one = unchecked.length === 1;
    blockers.push({
      fieldId: unchecked[0].id,
      message:
        "Publishing is blocked: " + countNoun(unchecked.length, "question") + (one ? " has a show or hide rule" : " have show or hide rules") +
        " that Oakportal cannot check (" + namesOf(unchecked.map(nameOf)) + "). Fix or remove " + (one ? "the rule" : "the rules") + " first.",
    });
  }
  if (status !== "PUBLISHED") {
    const choices = findPublishableChoiceProblems(questions);
    if (choices.duplicates.length > 0) {
      const one = choices.duplicates.length === 1;
      blockers.push({
        message: "Publishing is blocked: " + namesOf(choices.duplicates) + (one ? " has" : " have") +
          " choices that save the same answer. Remove one of the two and add it again with different wording, then save.",
      });
    }
    if (choices.nested.length > 0) {
      const one = choices.nested.length === 1;
      blockers.push({
        message: "Publishing is blocked: " + namesOf(choices.nested) + (one ? " has" : " have") +
          " a show or hide rule that depends on a choice nested under another choice, which rules cannot see. Change the rule first.",
      });
    }
  }

  // Warnings: a question with no label (an answerable question, or a heading), but not a page break, a hidden field, or an
  // info block with its own text.
  for (const question of questions) {
    if (hasText(question.label)) continue;
    if (question.type === "PAGE_BREAK" || question.type === "HIDDEN") continue;
    const inputType = readInputType(question.inputType);
    const isHeading = inputType === "info_heading_1" || inputType === "info_heading_2" || inputType === "info_heading_3";
    const isInfoBlock = inputType !== null && inputType.startsWith("info_");
    if (isInfoBlock && (hasText(question.hint) || hasText(question.placeholder))) continue;
    if (!isAnswerable(question.type) && !isHeading) continue;
    warnings.push({ fieldId: question.id, message: "A question has no label. Add one so people know what to answer." });
  }

  // Warnings: two keys that differ only in capitals, which the answers would mix up in exports.
  const byLowerKey = new Map<string, { id: string; keys: Set<string> }>();
  for (const question of questions) {
    const lower = question.key.toLowerCase();
    const entry = byLowerKey.get(lower) ?? { id: question.id, keys: new Set<string>() };
    entry.keys.add(question.key);
    byLowerKey.set(lower, entry);
  }
  for (const entry of byLowerKey.values()) {
    if (entry.keys.size > 1) {
      warnings.push({ fieldId: entry.id, message: "Two questions have keys that differ only in capitals (" + [...entry.keys].join(", ") + "). Rename one of them." });
    }
  }

  for (const question of questions) {
    if (question.type === "FILE_UPLOAD" && readFieldValidation(question.validation).maxFileSizeMb === null) {
      warnings.push({ fieldId: question.id, message: nameOf(question) + " has no size limit of its own, so files up to " + Math.round(MAX_UPLOAD_BYTES / (1024 * 1024)) + " MB are accepted. Set a lower one if you need to." });
    }
  }

  const settingsRead = readFormSettings(settings);
  if (settingsRead.saveAndContinue && !questions.some(isEmailQuestion)) {
    warnings.push({ message: "Save for later is on, but no question asks for an email address. Add one so people can get a link to come back to." });
  }

  if (settingsRead.responseTable.summaryFieldKeys.length === 0) {
    warnings.push({ message: "No questions are chosen for the response table. Choose at least one so responses are easy to scan." });
  }

  // A dropdown linked to a list with nothing in it (or a list that is gone) offers no choice, so a required one cannot be filled
  // in. A form already published is only warned, as for the other choice problems.
  for (const question of questions) {
    if (question.type !== "DROPDOWN" || question.optionPresetId === null || readFieldOptions(question.options).length > 0) continue;
    // Choices typed into a repeating section replace the list's, so the list being empty does not matter.
    if (readFieldValidation(question.validation).optionsFromRepeatFieldKey) continue;
    // A dropdown that also accepts a typed answer can still be answered, so it only warns.
    const canType = readFieldValidation(question.validation).allowCustomOption;
    if (question.isRequired && !question.isReadOnly && !canType && status !== "PUBLISHED") {
      blockers.push({
        fieldId: question.id,
        message: "Publishing is blocked: " + nameOf(question) + " is required, but its list of choices is empty or missing, so nobody can answer it. Add choices to the list, link another list, or make the question optional.",
      });
    } else {
      warnings.push({ fieldId: question.id, message: nameOf(question) + " is linked to a list that is empty or missing, so there is nothing to choose. Add choices to the list or link another one." });
    }
  }

  // A choice problem that already blocks publishing is listed once, as a blocker, not again here.
  const blocking = (question: (typeof questions)[number]) => status !== "PUBLISHED" && listFieldOptionProblems(question).includes("duplicate_value");
  const forWarnings = questions.filter((question) => !blocking(question)).map((question) => (status === "PUBLISHED" ? question : { ...question, condition: null }));
  for (const line of formatFormOptionProblems(forWarnings)) {
    warnings.push({ message: line });
  }

  return { blockers, warnings };
}
