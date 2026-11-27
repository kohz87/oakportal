import { TextArea, TextInput } from "@/components/ui";
import { answerInputName } from "@/server/forms/public/answer-input-name";
import type { PublicFormField } from "@/server/forms/public/public-form-view";

export interface PublicFormTextControlProps {
  field: PublicFormField;
  value: string;
  id: string;
}

// A single-line or long text answer. Signatures are typed names here.
export function PublicFormTextControl({ field, value, id }: PublicFormTextControlProps) {
  const name = answerInputName(field.key);
  const required = field.isRequired;
  const readOnly = field.isReadOnly;
  if (field.type === "LONG_TEXT") {
    return (
      <TextArea id={id} name={name} defaultValue={value} placeholder={field.placeholder ?? undefined} required={required} readOnly={readOnly} maxLength={5000} rows={5} />
    );
  }
  return (
    <TextInput
      id={id}
      name={name}
      defaultValue={value}
      placeholder={field.placeholder ?? undefined}
      required={required}
      readOnly={readOnly}
      maxLength={5000}
      type="text"
    />
  );
}
