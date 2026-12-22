import { TextArea, TextInput } from "@/components/ui";
import { answerLengthLimit } from "@/server/forms/answer-length-limit";
import { inputAttributes } from "@/lib/forms/checks/input-attributes";
import { readNumberText } from "@/lib/forms/checks/read-number-text";
import { isListInputType } from "@/lib/forms/is-list-input-type";
import { answerInputName } from "@/server/forms/public/answer-input-name";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { isNricFinLabel } from "@/server/forms/is-nric-fin-label";
import type { PublicFieldAria } from "./public-field-aria";
import { PublicIdNumberInput } from "./PublicIdNumberInput";

export interface PublicFormTextControlProps {
  field: PublicFormField;
  value: string;
  id: string;
  aria: PublicFieldAria;
  /** What is answered so far and today's Singapore day: the browser attributes come from the same rules the server checks. */
  answers?: Record<string, unknown>;
  today?: string;
}

// A single-line or long text answer, in the box the question's answer type calls for (text, email, phone, number). Signatures are
// typed names here. The two imported list questions are a plain long text box for now.
export function PublicFormTextControl({ field, value, id, aria, answers = {}, today = "" }: PublicFormTextControlProps) {
  const name = answerInputName(field.key);
  const required = field.isRequired;
  const readOnly = field.isReadOnly;
  const attributes = inputAttributes({ type: field.type, inputType: field.inputType, rules: field.validation, answers, today });
  // A number box cannot hold "1,000": a stored or default answer with a comma is shown as the number it means.
  const asNumber = attributes.type === "number" ? readNumberText(value) : null;
  const shown = asNumber === null ? value : value.replace(/,/g, "").trim();
  if (field.type === "LONG_TEXT" || isListInputType(field.inputType)) {
    return (
      <TextArea
        id={id}
        name={name}
        defaultValue={value}
        placeholder={field.placeholder ?? undefined}
        required={required}
        readOnly={readOnly}
        minLength={attributes.minLength}
        maxLength={attributes.maxLength ?? answerLengthLimit(field)}
        rows={5}
        {...aria}
      />
    );
  }
  if (field.isIdNumber && !readOnly) {
    return (
      <PublicIdNumberInput
        id={id}
        name={name}
        defaultValue={shown}
        placeholder={field.placeholder ?? undefined}
        required={required}
        maxLength={attributes.maxLength ?? answerLengthLimit(field)}
        checksLetter={isNricFinLabel(field.label, field.key)}
        errorId={id + "-error"}
        {...aria}
      />
    );
  }
  return (
    <TextInput
      id={id}
      name={name}
      defaultValue={shown}
      placeholder={field.placeholder ?? undefined}
      required={required}
      readOnly={readOnly}
      type={attributes.type}
      inputMode={attributes.inputMode}
      autoComplete={attributes.autoComplete}
      step={attributes.step}
      min={attributes.min}
      max={attributes.max}
      minLength={attributes.minLength}
      maxLength={attributes.type === "number" ? undefined : (attributes.maxLength ?? answerLengthLimit(field))}
      {...aria}
    />
  );
}
