import { answerInputName } from "@/server/forms/public/answer-input-name";
import type { PublicFormField } from "@/server/forms/public/public-form-view";

export interface PublicFormDropdownControlProps {
  field: PublicFormField;
  value: string;
  id: string;
}

// A dropdown of the question's options. The empty choice is the first option.
export function PublicFormDropdownControl({ field, value, id }: PublicFormDropdownControlProps) {
  return (
    <select id={id} className="input" name={answerInputName(field.key)} defaultValue={value} required={field.isRequired}>
      <option value="">Choose one</option>
      {field.options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
