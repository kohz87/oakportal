import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormChoiceControl } from "./PublicFormChoiceControl";
import { PublicFormDropdownControl } from "./PublicFormDropdownControl";
import { PublicFormFileControl } from "./PublicFormFileControl";
import { PublicFormTextControl } from "./PublicFormTextControl";

export interface PublicFormControlProps {
  field: PublicFormField;
  value: unknown;
  storedName: string | null;
  uploadUrl: string;
  /** The id the question's label points at. */
  id: string;
}

// Picks the control for a question type. Every answer is posted under its own prefixed name.
export function PublicFormControl({ field, value, storedName, uploadUrl, id }: PublicFormControlProps) {
  const text = typeof value === "string" ? value : "";
  if (field.type === "SINGLE_CHOICE" || field.type === "MULTIPLE_CHOICE") {
    const chosen = Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : text ? [text] : [];
    return <PublicFormChoiceControl field={field} chosen={chosen} />;
  }
  if (field.type === "DROPDOWN") return <PublicFormDropdownControl field={field} value={text} id={id} />;
  if (field.type === "FILE_UPLOAD") return <PublicFormFileControl field={field} storedName={storedName} uploadUrl={uploadUrl} id={id} />;
  return <PublicFormTextControl field={field} value={text} id={id} />;
}
