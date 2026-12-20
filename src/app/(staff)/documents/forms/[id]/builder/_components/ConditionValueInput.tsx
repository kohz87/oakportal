import { FieldWarning, SelectInput, TextInput } from "@/components/ui";
import type { RuleChoice } from "../_lib/editable-field";

export interface ConditionValueInputProps {
  /** Spoken name of the box, e.g. "Answer for condition 2 in group 1". */
  label: string;
  value: string;
  /** The choices of the question the rule reads. Without them the answer is typed. */
  choices?: RuleChoice[];
  onChange: (value: string) => void;
}

// The answer a condition compares with. A question with choices offers them by their wording and keeps the choice's stored
// value; any other question keeps a text box. A saved answer that is no longer a choice stays listed, marked, so a save
// does not silently change the rule.
export function ConditionValueInput({ label, value, choices, onChange }: ConditionValueInputProps) {
  if (!choices || choices.length === 0) {
    return <TextInput aria-label={label} maxLength={2000} value={value} onChange={(event) => onChange(event.target.value)} />;
  }
  // Two choices that save the same answer are one entry here.
  const options: { value: string; label: string }[] = [];
  for (const choice of choices) {
    if (!options.some((option) => option.value === choice.value)) options.push({ value: choice.value, label: choice.label });
  }
  const stale = value !== "" && !choices.some((choice) => choice.value === value);
  if (stale) options.push({ value, label: "Saved answer (not one of the choices now)" });
  return (
    <>
      <SelectInput
        aria-label={label}
        value={value}
        options={[{ value: "", label: "Choose an answer" }, ...options]}
        onChange={(event) => onChange(event.target.value)}
      />
      {stale ? <FieldWarning>The saved answer is not one of this question&apos;s choices, so the condition may never be met. Pick the answer again.</FieldWarning> : null}
    </>
  );
}
