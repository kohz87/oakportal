import { answerInputName } from "@/server/forms/public/answer-input-name";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import type { PublicFieldAria } from "./public-field-aria";

export interface PublicFormDropdownControlProps {
  field: PublicFormField;
  value: string;
  id: string;
  aria: PublicFieldAria;
}

// A dropdown of the question's options. The empty choice is the first option.
export function PublicFormDropdownControl({ field, value, id, aria }: PublicFormDropdownControlProps) {
  return (
    <select id={id} className="input" name={answerInputName(field.key)} defaultValue={value} required={field.isRequired} {...aria}>
      <option value="">Choose one</option>
      {field.options.map((option, index) => (
        <option key={index + ":" + option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
