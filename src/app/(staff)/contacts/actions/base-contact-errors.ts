import "@/lib/validation/install-zod-messages";
import { createContactSchema } from "@/server/contacts/schemas";
import { mergeFieldErrors } from "../../_shared/merge-field-errors";
import type { ContactFormValues } from "./read-contact-form";
import { toCreateInput } from "./to-create-input";

// The messages for the contact's own fields (name, ID type and number, and so on), checked without its email and phone,
// so the form can show them together with the email and phone messages instead of one round after the other.
export function baseContactErrors(values: ContactFormValues): Record<string, string[]> {
  const parsed = createContactSchema.safeParse({ ...toCreateInput(values), details: [] });
  const errors: Record<string, string[]> = {};
  if (parsed.success) return errors;
  for (const issue of parsed.error.issues) mergeFieldErrors(errors, { [issue.path.join(".") || "_form"]: [issue.message] });
  return errors;
}
