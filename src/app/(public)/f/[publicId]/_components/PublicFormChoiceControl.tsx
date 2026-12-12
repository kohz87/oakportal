import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { answerInputName } from "@/server/forms/public/answer-input-name";
import type { PublicFieldAria } from "./public-field-aria";

export interface PublicFormChoiceControlProps {
  field: PublicFormField;
  chosen: string[];
  aria: PublicFieldAria;
}

// Single choice (radio buttons) or multiple choice (check boxes), one row per option. The wrong-answer marks sit on the
// group (PublicFormFieldRow), not on each option; only the first option takes focus.
export function PublicFormChoiceControl({ field, chosen, aria }: PublicFormChoiceControlProps) {
  const multiple = field.type === "MULTIPLE_CHOICE";
  const name = answerInputName(field.key);
  return (
    <fieldset className="fs pub-choice">
      {field.options.map((option, index) => (
        <label key={index + ":" + option.value} className="tgl">
          <input
            {...(option === field.options[0] && aria.autoFocus ? { autoFocus: true } : {})}
            type={multiple ? "checkbox" : "radio"}
            name={name}
            value={option.value}
            defaultChecked={(multiple && option.requiredSelected) || chosen.includes(option.value)}
            disabled={multiple && option.requiredSelected}
            required={!multiple && field.isRequired && chosen.length === 0 && option === field.options[0]}
          />
          <span>
            <b>{option.requiredSelected ? option.label + " (Required)" : option.label}</b>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
