import { FieldWarning } from "@/components/ui";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { isStaticField } from "@/server/forms/public/static-field-types";
import { PublicFormControl } from "./PublicFormControl";
import { publicFieldAria } from "./public-field-aria";
import { publicFieldId } from "./public-field-id";
import { PublicFormStaticBlock } from "./PublicFormStaticBlock";

export interface PublicFormFieldRowProps {
  field: PublicFormField;
  value: unknown;
  storedName: string | null;
  uploadUrl: string;
  /** True when the draft really holds an ID number for this question. */
  hasStoredId?: boolean;
  /** The plain line saying what is wrong with this answer, when the last submit failed on it. */
  error?: string | null;
  /** True for the first wrong question: it takes focus when the page opens. */
  focusFirst?: boolean;
  /** A warning for staff shown under the question (the staff preview only). */
  warning?: string | null;
  /** The question's show or hide rule in plain words (the staff preview only). */
  note?: string | null;
}

// One question: its label and help text, then the control for its type.
export function PublicFormFieldRow({ field, value, storedName, uploadUrl, hasStoredId = false, error = null, focusFirst = false, warning = null, note = null }: PublicFormFieldRowProps) {
  if (field.type === "HIDDEN") return null;
  if (isStaticField(field.type)) {
    return (
      <>
        <PublicFormStaticBlock field={field} />
        {note ? <p className="foot-note">{note}</p> : null}
        <FieldWarning>{warning}</FieldWarning>
      </>
    );
  }
  const id = publicFieldId(field.key);
  const aria = publicFieldAria(id, error, focusFirst);
  const choice = field.type === "SINGLE_CHOICE" || field.type === "MULTIPLE_CHOICE";
  const labelText = field.hideLabel || !field.label ? null : (
    <>
      {field.label}
      {field.isRequired || field.requiredMark ? <span aria-hidden="true"> *</span> : null}
    </>
  );
  return (
    <div
      className="pub-row"
      role={choice ? (field.type === "SINGLE_CHOICE" ? "radiogroup" : "group") : undefined}
      aria-labelledby={choice && labelText ? id + "-label" : undefined}
      {...(choice ? { "aria-invalid": aria["aria-invalid"], "aria-describedby": aria["aria-describedby"] } : {})}
    >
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
      {hasStoredId && field.isIdNumber ? (
        <p className="foot-note">For your safety the page never shows an ID number back. A saved draft keeps the one you gave: leave this blank to keep it, or type it again to replace it.</p>
      ) : null}
      <PublicFormControl field={field} value={value} storedName={storedName} uploadUrl={uploadUrl} id={id} aria={aria} />
      {error ? (
        <p id={id + "-error"} role="alert" className="foot-note">
          {error}
        </p>
      ) : null}
      {note ? <p className="foot-note">{note}</p> : null}
      <FieldWarning>{warning}</FieldWarning>
    </div>
  );
}
