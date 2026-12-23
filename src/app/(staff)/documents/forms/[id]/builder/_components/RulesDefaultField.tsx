import { DateInput, Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import { readInputType } from "@/lib/forms/input-type";

export interface RulesDefaultFieldProps {
  rules: FieldValidation;
  inputType: string | null;
  /** A long text question: its default may have line breaks. */
  multiline?: boolean;
  /** A dropdown's own choices (stored value and wording): the default is one of them. */
  choices?: { value: string; label: string }[];
}

// The answer a question starts with. A date uses the app's date box (it posts YYYY-MM-DD); a dropdown offers its own choices; a long
// text has a text area; other kinds use a text box (a number is typed as text so a stored "1,000" is kept as it is).
export function RulesDefaultField({ rules, inputType, multiline = false, choices }: RulesDefaultFieldProps) {
  const kind = readInputType(inputType);
  const value = rules.defaultValue ?? "";
  if (choices) {
    const options = [{ value: "", label: "No default" }, ...choices.map((choice) => ({ value: choice.value, label: choice.label }))];
    if (value !== "" && !choices.some((choice) => choice.value === value)) options.push({ value, label: value });
    return (
      <Field label="Default answer">
        <SelectInput name="rule:defaultValue" defaultValue={value} options={options} />
      </Field>
    );
  }
  return (
    <Field label="Default answer">
      {kind === "date" ? (
        <DateInput name="rule:defaultValue" todayShortcut={false} defaultValue={value} />
      ) : multiline ? (
        <TextArea name="rule:defaultValue" defaultValue={value} rows={3} />
      ) : (
        <TextInput name="rule:defaultValue" inputMode={kind === "number" ? "decimal" : undefined} defaultValue={value} />
      )}
    </Field>
  );
}
