import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { answerInputName } from "@/server/forms/public/answer-input-name";

export interface PublicFormChoiceControlProps {
  field: PublicFormField;
  chosen: string[];
}

// Single choice (radio buttons) or multiple choice (check boxes), one row per option.
export function PublicFormChoiceControl({ field, chosen }: PublicFormChoiceControlProps) {
  const multiple = field.type === "MULTIPLE_CHOICE";
  const name = answerInputName(field.key);
  return (
    <fieldset className="fs" style={{ gap: 0 }}>
      {field.options.map((option) => (
        <label key={option.value} className="tgl">
          <input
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
