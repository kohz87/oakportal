import { answerInputName } from "@/server/forms/public/answer-input-name";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import type { PublicFieldAria } from "./public-field-aria";
import { PublicCustomOptionInput } from "./PublicCustomOptionInput";
import { PublicSearchableSelect } from "./PublicSearchableSelect";

export interface PublicFormDropdownControlProps {
  field: PublicFormField;
  value: string;
  id: string;
  aria: PublicFieldAria;
}

// A dropdown of the question's options. The empty choice is the first option. A dropdown that takes the person's own answer is a
// text box with the choices as suggestions (it works with no script). With script, a long list can be searched.
export function PublicFormDropdownControl({ field, value, id, aria }: PublicFormDropdownControlProps) {
  const options = field.options.map((option) => ({ value: option.value, label: option.label }));
  const name = answerInputName(field.key);
  // A dropdown fed by a section has no choices until the entries are saved (with no script): the browser must not block on it.
  // The server still asks for an answer.
  const waitingForEntries = !!field.validation?.optionsFromRepeatFieldKey && field.options.length === 0;
  const required = field.isRequired && !waitingForEntries;
  if (field.choice?.allowCustom) {
    return <PublicCustomOptionInput id={id} name={name} options={options} value={value} required={required} disabled={field.isReadOnly} aria={aria} />;
  }
  return <PublicSearchableSelect id={id} name={name} options={options} value={value} required={required} disabled={field.isReadOnly} placeholder={field.placeholder ?? undefined} aria={aria} />;
}
