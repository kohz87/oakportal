import { Field, FieldWarning, SelectInput, TextInput } from "@/components/ui";
import type { RuleChoice } from "../_lib/editable-field";

export interface RuleAnswerFieldProps {
  /** The choices of the question the rule reads; without them the answer is typed. */
  choices?: RuleChoice[];
  defaultValue?: string;
}

// The "Answer is" box of a show or hide rule. A question with choices offers them by their wording and stores the choice's
// value, which is what a client's answer is compared with; any other question keeps a text box.
export function RuleAnswerField({ choices, defaultValue = "" }: RuleAnswerFieldProps) {
  if (!choices) {
    return (
      <Field label="Answer is">
        <TextInput name="conditionEquals" maxLength={2000} defaultValue={defaultValue} required />
      </Field>
    );
  }
  // Two choices that save the same answer are one entry here.
  const options = choices.filter((choice, index) => choices.findIndex((other) => other.value === choice.value) === index);
  // A saved answer that is no longer one of the choices stays listed, marked, or the box would show another choice and a save would change the rule.
  const stale = defaultValue !== "" && !choices.some((choice) => choice.value === defaultValue);
  if (stale) options.push({ value: defaultValue, label: defaultValue + " (not one of the choices now)" });
  return (
    <>
      <Field label="Answer is">
        <SelectInput name="conditionEquals" options={[{ value: "", label: "Choose an answer" }, ...options]} defaultValue={defaultValue} required />
      </Field>
      {stale ? <FieldWarning>The saved answer is not one of this question&apos;s choices, so the rule may never be met. Pick the answer again and save.</FieldWarning> : null}
    </>
  );
}
