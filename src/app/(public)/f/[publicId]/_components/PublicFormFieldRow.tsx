import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { isStaticField } from "@/server/forms/public/static-field-types";
import { PublicFormControl } from "./PublicFormControl";
import { publicFieldId } from "./public-field-id";
import { PublicFormStaticBlock } from "./PublicFormStaticBlock";

export interface PublicFormFieldRowProps {
  field: PublicFormField;
  value: unknown;
  storedName: string | null;
  uploadUrl: string;
  /** True when the page was opened from a saved draft. */
  onDraft?: boolean;
}

// One question: its label and help text, then the control for its type.
export function PublicFormFieldRow({ field, value, storedName, uploadUrl, onDraft = false }: PublicFormFieldRowProps) {
  if (field.type === "HIDDEN") return null;
  if (isStaticField(field.type)) return <PublicFormStaticBlock field={field} />;
  const id = publicFieldId(field.key);
  const choice = field.type === "SINGLE_CHOICE" || field.type === "MULTIPLE_CHOICE";
  const labelText = field.hideLabel || !field.label ? null : (
    <>
      {field.label}
      {field.isRequired ? <span aria-hidden="true"> *</span> : null}
    </>
  );
  return (
    <section className="pub-row" role={choice ? "group" : undefined} aria-labelledby={choice && labelText ? id + "-label" : undefined}>
      {labelText ? (
        choice ? (
          <span id={id + "-label"} className="field pub-label">
            {labelText}
          </span>
        ) : (
          <label htmlFor={id} className="field pub-label">
            {labelText}
          </label>
        )
      ) : null}
      {field.helpText ? <p className="foot-note">{field.helpText}</p> : null}
      {onDraft && field.isIdNumber ? (
        <p className="foot-note">For your safety an ID number is not kept on a saved draft. Enter it again before you submit.</p>
      ) : null}
      <PublicFormControl field={field} value={value} storedName={storedName} uploadUrl={uploadUrl} id={id} />
    </section>
  );
}
