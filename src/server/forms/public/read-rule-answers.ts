import { answerInputName } from "./answer-input-name";
import { CHOICE_CLIP_LIMIT, answerClipLimit } from "./answer-clip-limit";
import { clipAnswer } from "./clip-answer";
import { dropdownValueOfText } from "./dropdown-value-of-text";
import { fileInputName } from "./file-input-name";
import { readEntryRuleAnswers } from "./read-entry-rule-answers";

export interface RuleControl {
  name: string;
  type: string;
  value: string;
  checked?: boolean;
  files?: { length: number } | null;
  disabled?: boolean;
  /** A real element answers ":disabled" for a control disabled by its fieldset too. */
  matches?: (selector: string) => boolean;
}

// Reads the answers the browser can see from the rendered controls, so the rules run on what the person has entered.
// Questions in kept (ID numbers, files already stored) have no control worth reading, so they are marked "kept" and a
// blank control never overrides them. Disabled controls are read too, because a hidden question is disabled.
export function readRuleAnswers(
  controls: readonly RuleControl[],
  fields: readonly { key: string; type: string; dropdownChoices?: readonly { value: string; label: string }[] }[],
  kept: ReadonlySet<string>,
): Record<string, unknown> {
  const answers: Record<string, unknown> = {};
  for (const key of kept) answers[key] = "kept";

  for (const field of fields) {
    const named = controls.filter((control) => control.name === answerInputName(field.key));
    if (named.length === 0) {
      // A question inside a repeating section has one control per entry: a rule outside the section sees them as a list.
      const perEntry = readEntryRuleAnswers(controls, field, (entryField) => readRuleAnswers(controls, [entryField], new Set())[entryField.key]);
      if (perEntry) answers[field.key] = perEntry;
    }
    if (named.length > 0) {
      let value: unknown;
      if (field.type === "MULTIPLE_CHOICE" && named.some((control) => control.type === "checkbox")) {
        value = named.filter((control) => control.type === "checkbox" && control.checked).map((control) => clipAnswer(control.value, CHOICE_CLIP_LIMIT));
      } else if (named.some((control) => control.type === "radio")) {
        const checked = named.find((control) => control.type === "radio" && control.checked);
        value = checked ? clipAnswer(checked.value, CHOICE_CLIP_LIMIT) : "";
      } else {
        const text = clipAnswer(named[0].value, field.type === "DROPDOWN" ? CHOICE_CLIP_LIMIT : answerClipLimit({ type: field.type }));
        // A dropdown that takes its own answer shows the wording; the rules compare the stored value.
        value = field.type === "DROPDOWN" && field.dropdownChoices ? dropdownValueOfText(field.dropdownChoices, text) : text;
      }
      const blank = value === "" || (Array.isArray(value) && value.length === 0);
      if (!(blank && kept.has(field.key))) answers[field.key] = value;
    }

    if (field.type === "FILE_UPLOAD") {
      const files = controls.filter((control) => control.name === fileInputName(field.key));
      if (files.some((control) => (control.files?.length ?? 0) > 0)) answers[field.key] = ["file"];
    }
  }

  return answers;
}
