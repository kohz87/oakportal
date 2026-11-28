import { formString } from "./form-string";

// The one-time token the form page carried (hidden input "submit"), or null when missing or oversized.
export function submitTokenFromForm(form: FormData): string | null {
  const token = formString(form, "submit");
  return token !== null && token.length <= 200 ? token : null;
}
