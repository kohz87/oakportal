import type { ContactFormValues } from "./read-contact-form";

// True when Create anyway was pressed for exactly the name, email and phone the warning was about. If any of them was
// changed since, the answer is no and the contact is checked again.
export function isConfirmedMatch(formData: FormData, values: ContactFormValues): boolean {
  const text = (name: string) => String(formData.get(name) ?? "").trim();
  return (
    text("confirmPossibleMatch") === "yes" &&
    text("warnedName") === values.fullName &&
    text("warnedEmail") === values.email &&
    text("warnedPhone") === values.phone
  );
}
