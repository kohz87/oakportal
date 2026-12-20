import { Field, TextInput } from "@/components/ui";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";

export interface RulesTextFieldsProps {
  rules: FieldValidation;
}

// The length and text checks of a text question. Each box posts rule:<Oakcloud key>; a blank box clears the rule.
export function RulesTextFields({ rules }: RulesTextFieldsProps) {
  return (
    <div className="stack">
      <Field label="Shortest length">
        <TextInput type="number" name="rule:minLength" min={0} max={5000} defaultValue={rules.minLength ?? ""} />
      </Field>
      <Field label="Longest length">
        <TextInput type="number" name="rule:maxLength" min={1} max={5000} defaultValue={rules.maxLength ?? ""} />
      </Field>
      <Field label="Must start with">
        <TextInput name="rule:startsWith" defaultValue={rules.startsWith ?? ""} />
      </Field>
      <Field label="Must include">
        <TextInput name="rule:containsText" defaultValue={rules.containsText ?? ""} />
      </Field>
      <Field label="Must not include">
        <TextInput name="rule:notContainsText" defaultValue={rules.notContainsText ?? ""} />
      </Field>
      <Field label="Must end with">
        <TextInput name="rule:endsWith" defaultValue={rules.endsWith ?? ""} />
      </Field>
    </div>
  );
}
