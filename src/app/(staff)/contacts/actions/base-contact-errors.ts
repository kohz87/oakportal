import "@/lib/validation/install-zod-messages";
import { idNumberProblem } from "@/server/contacts/id-number-problem";
import { createContactSchema } from "@/server/contacts/schemas";
import { mergeFieldErrors } from "../../_shared/merge-field-errors";
import type { ContactFormValues } from "./read-contact-form";
import { toCreateInput } from "./to-create-input";

// The messages for the contact's own fields (name, ID type and number, and so on), checked without its email and phone,
// so the form can show them together with the email and phone messages instead of one round after the other.
// The schema's cross-field rules (the ID type for a number, the NRIC check letter) do not run while another field is wrong, so
// they are checked here too: an NRIC that does not look right is flagged on the first submit, whatever else is wrong.
export function baseContactErrors(values: ContactFormValues): Record<string, string[]> {
  const parsed = createContactSchema.safeParse({ ...toCreateInput(values), details: [] });
  const errors: Record<string, string[]> = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) mergeFieldErrors(errors, { [issue.path.join(".") || "_form"]: [issue.message] });
  }
  if (values.idNumber && !values.identificationType) mergeFieldErrors(errors, { identificationType: ["Choose the ID type for this number."] });
  const problem = idNumberProblem(values.identificationType, values.idNumber);
  if (problem) mergeFieldErrors(errors, { idNumber: [problem] });
  return errors;
}
