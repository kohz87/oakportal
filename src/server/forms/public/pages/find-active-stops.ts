import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import type { PublicFormField } from "../public-form-view";

// The info blocks that stop the person going on while they are shown: a paragraph block with "stops progress" on, whose
// rule does not hide it. An HTML block never stops (as in Oakcloud).
export function findActiveStops(fields: readonly PublicFormField[], hidden: ReadonlySet<string>): PublicFormField[] {
  return fields.filter((field) => field.type === "PARAGRAPH" && readFieldValidation(field.validation).infoStopsProgress && !hidden.has(field.key));
}
