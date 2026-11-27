import { readOptionalText } from "../../../_shared/read-optional-text";

// The scope-of-work choice from the variant form. The field is left off the form for someone without access to partials,
// and then undefined keeps the stored scope; a blank choice ("None yet") is null and clears it.
export function readScopeField(formData: FormData): string | null | undefined {
  return formData.has("sowPartialId") ? readOptionalText(formData, "sowPartialId") : undefined;
}
