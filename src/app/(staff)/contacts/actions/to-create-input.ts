import type { ContactFormValues } from "./read-contact-form";

// Input for createContact. Blank fields are left out so the schema only sees what was typed.
export function toCreateInput(values: ContactFormValues): Record<string, string> {
  const corporate = values.contactType === "CORPORATE";
  const input: Record<string, string> = {
    contactType: values.contactType,
    fullName: values.fullName,
    nationality: values.nationality,
    identificationType: values.identificationType,
    idNumber: values.idNumber,
    corporateName: corporate ? values.fullName : "",
    corporateUen: corporate && values.identificationType === "UEN" ? values.idNumber : "",
  };
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value !== ""));
}
