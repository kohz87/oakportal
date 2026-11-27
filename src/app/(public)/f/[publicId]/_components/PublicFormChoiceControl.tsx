import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { answerInputName } from "@/server/forms/public/answer-input-name";
import type { PublicFieldAria } from "./public-field-aria";

export interface PublicFormChoiceControlProps {
  field: PublicFormField;
  chosen: string[];
  aria: PublicFieldAria;
}

// Single choice (radio buttons) or multiple choice (check boxes), one row per option.
export function PublicFormChoiceControl({ field, chosen, aria }: PublicFormChoiceControlProps) {
  const multiple = field.type === "MULTIPLE_CHOICE";
  const name = answerInputName(field.key);
  return (
    <fieldset className="fs pub-choice">
      {field.options.map((option) => (
        <label key={option.value} className="tgl">
          <input
            {...(option === field.options[0] ? aria : { "aria-invalid": aria["aria-invalid"] })}
            type={multiple ? "checkbox" : "radio"}
            name={name}
            value={option.value}
            defaultChecked={chosen.includes(option.value)}
            required={!multiple && field.isRequired && chosen.length === 0 && option === field.options[0]}
          />
          <span>
            <b>{option.label}</b>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
