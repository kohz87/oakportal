import type { DraftUpload } from "@/server/forms/public/load-draft-uploads";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { readInputType } from "@/lib/forms/input-type";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { uploadLimits } from "@/server/forms/public/upload-limits";
import { PublicFormChoiceControl } from "./PublicFormChoiceControl";
import { PublicFormDateControl } from "./PublicFormDateControl";
import { PublicFormDropdownControl } from "./PublicFormDropdownControl";
import { PublicFormFileControl } from "./PublicFormFileControl";
import { PublicFormNameCheckControl } from "./PublicFormNameCheckControl";
import { PublicFormPhoneControl } from "./PublicFormPhoneControl";
import { PublicFormSignatureControl } from "./PublicFormSignatureControl";
import { PublicFormTextControl } from "./PublicFormTextControl";
import { PublicFormTimeZoneControl } from "./PublicFormTimeZoneControl";
import type { PublicFieldAria } from "./public-field-aria";

export interface PublicFormControlProps {
  field: PublicFormField;
  value: unknown;
  /** The files the draft keeps for this question. */
  uploads: DraftUpload[];
  uploadUrl: string;
  /** The id the question's label points at. */
  id: string;
  /** Error marking for the control (empty when the answer is fine). */
  aria: PublicFieldAria;
  /** The answers so far and today's Singapore day (a date box's bounds can depend on another date). */
  answers?: Record<string, unknown>;
  today?: string;
  /** True when the page was opened from a saved draft. */
  hasDraft?: boolean;
  /** The staff preview: a name check makes no call. */
  preview?: boolean;
}

// Picks the control for a question type, and for a short text its answer type. Every answer is posted under its own prefixed name.
export function PublicFormControl({ field, value, uploads, uploadUrl, id, aria, answers = {}, today = "", hasDraft = false, preview = false }: PublicFormControlProps) {
  const text = typeof value === "string" ? value : "";
  if (field.type === "SINGLE_CHOICE" || field.type === "MULTIPLE_CHOICE") {
    return <PublicFormChoiceControl field={field} chosen={value} aria={aria} hasDraft={hasDraft} />;
  }
  if (field.type === "SIGNATURE") return <PublicFormSignatureControl field={field} value={text} id={id} aria={aria} />;
  if (field.type === "DROPDOWN") return <PublicFormDropdownControl field={field} value={text} id={id} aria={aria} />;
  if (field.type === "FILE_UPLOAD") {
    const removeUrl = uploadUrl.replace(/\/upload$/, "/remove-file");
    return <PublicFormFileControl field={field} uploads={uploads} limits={uploadLimits(field.validation)} uploadUrl={uploadUrl} removeUrl={removeUrl} id={id} aria={aria} />;
  }
  if (field.type === "COMPANY_NAME_CHECK") {
    const checkUrl = preview ? undefined : uploadUrl.replace(/\/upload$/, "/name-check");
    return <PublicFormNameCheckControl field={field} value={text} id={id} aria={aria} checkUrl={checkUrl} />;
  }
  if (field.type === "SHORT_TEXT") {
    const inputType = readInputType(field.inputType);
    if (inputType === "date") return <PublicFormDateControl field={field} value={text} id={id} aria={aria} today={today} />;
  }
  if (field.type === "SHORT_TEXT" && !field.isReadOnly) {
    const inputType = readInputType(field.inputType);
    if (inputType === "time_timezone") return <PublicFormTimeZoneControl field={field} value={value} id={id} aria={aria} />;
    if (inputType === "phone" && readFieldValidation(field.validation).splitPhoneCountryCode) {
      return <PublicFormPhoneControl field={field} value={text} id={id} aria={aria} />;
    }
  }
  return <PublicFormTextControl field={field} value={text} id={id} aria={aria} answers={answers} today={today} />;
}
