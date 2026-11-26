import { formString } from "./form-string";

// The resume token a posted form carries (hidden input "draft"), or null.
export function draftTokenFromForm(form: FormData): string | null {
  return formString(form, "draft");
}
