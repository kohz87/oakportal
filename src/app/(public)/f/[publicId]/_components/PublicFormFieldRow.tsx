import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { isStaticField } from "@/server/forms/public/static-field-types";
import { PublicFormControl } from "./PublicFormControl";
import { PublicFormStaticBlock } from "./PublicFormStaticBlock";

export interface PublicFormFieldRowProps {
  field: PublicFormField;
  value: unknown;
  storedName: string | null;
  uploadUrl: string;
}

// One question: its label and help text, then the control for its type.
export function PublicFormFieldRow({ field, value, storedName, uploadUrl }: PublicFormFieldRowProps) {
  if (field.type === "HIDDEN") return null;
  if (isStaticField(field.type)) return <PublicFormStaticBlock field={field} />;
  return (
    <section style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {field.hideLabel || !field.label ? null : (
        <span className="field" style={{ fontWeight: 600, display: "block" }}>
          {field.label}
          {field.isRequired ? <span aria-hidden="true"> *</span> : null}
        </span>
      )}
      {field.helpText ? <p className="foot-note">{field.helpText}</p> : null}
      <PublicFormControl field={field} value={value} storedName={storedName} uploadUrl={uploadUrl} />
    </section>
  );
}
