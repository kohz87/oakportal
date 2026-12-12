import { answerInputName } from "./answer-input-name";
import { clipAnswer } from "./clip-answer";
import { fileInputName } from "./file-input-name";

export interface RuleControl {
  name: string;
  type: string;
  value: string;
  checked?: boolean;
  files?: { length: number } | null;
}

// Reads the answers the browser can see from the rendered controls, so the rules run on what the person has entered.
// Questions in kept (ID numbers, files already stored) have no control worth reading, so they are marked "kept" and a
// blank control never overrides them. Disabled controls are read too, because a hidden question is disabled.
export function readRuleAnswers(
  controls: readonly RuleControl[],
  fields: readonly { key: string; type: string }[],
  kept: ReadonlySet<string>,
): Record<string, unknown> {
  const answers: Record<string, unknown> = {};
  for (const key of kept) answers[key] = "kept";

  for (const field of fields) {
    const named = controls.filter((control) => control.name === answerInputName(field.key));
    if (named.length > 0) {
      let value: unknown;
      if (field.type === "MULTIPLE_CHOICE" && named.some((control) => control.type === "checkbox")) {
        value = named.filter((control) => control.type === "checkbox" && control.checked).map((control) => clipAnswer(control.value));
      } else if (named.some((control) => control.type === "radio")) {
        const checked = named.find((control) => control.type === "radio" && control.checked);
        value = checked ? clipAnswer(checked.value) : "";
      } else {
        value = clipAnswer(named[0].value);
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
