import { Field, TextInput } from "@/components/ui";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";

export interface RulesNumberFieldsProps {
  rules: FieldValidation;
}

// The number bounds of a number question: smallest, largest and an exact value. Formula bounds are not checked and are shown
// as kept in RulesKeptNote.
export function RulesNumberFields({ rules }: RulesNumberFieldsProps) {
  return (
    <div className="stack">
      <Field label="Smallest number">
        <TextInput type="number" step="any" name="rule:min" defaultValue={rules.min ?? ""} />
      </Field>
      <Field label="Largest number">
        <TextInput type="number" step="any" name="rule:max" defaultValue={rules.max ?? ""} />
      </Field>
      <Field label="Exact number">
        <TextInput type="number" step="any" name="rule:equal" defaultValue={rules.equal ?? ""} />
      </Field>
    </div>
  );
}
