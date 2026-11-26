import type { ContactFormValues } from "./read-contact-form";

// Input for updateContact. Text fields are sent even when blank, so a cleared nationality is saved as cleared.
// The ID type and number are sent only when typed, and a UEN only when a company types a new one,
// so opening and saving the form never changes data nobody typed.
export function toUpdateInput(values: ContactFormValues): Record<string, string> {
  const corporate = values.contactType === "CORPORATE";
  const input: Record<string, string> = {
    contactId: values.contactId,
    fullName: values.fullName,
    nationality: values.nationality,
    corporateName: corporate ? values.fullName : "",
  };
  if (values.contactType) input.contactType = values.contactType;
  if (values.identificationType) input.identificationType = values.identificationType;
  if (values.idNumber) input.idNumber = values.idNumber;
  if (corporate && values.identificationType === "UEN" && values.idNumber) input.corporateUen = values.idNumber;
  return input;
}
