export interface ContactFormValues {
  contactId: string;
  contactType: string;
  fullName: string;
  nationality: string;
  identificationType: string;
  idNumber: string;
  email: string;
  phone: string;
  purposes: string[];
}

// Reads the shared contact form. Text is trimmed; a missing field reads as an empty string.
export function readContactForm(formData: FormData): ContactFormValues {
  const text = (name: string) => String(formData.get(name) ?? "").trim();
  return {
    contactId: text("contactId"),
    contactType: text("contactType"),
    fullName: text("fullName"),
    nationality: text("nationality"),
    identificationType: text("identificationType"),
    idNumber: text("idNumber"),
    email: text("email"),
    phone: text("phone"),
    purposes: formData
      .getAll("purposes")
      .map((value) => String(value).trim())
      .filter((value) => value.length > 0),
  };
}
