export interface ContactFormValues {
  contactId: string;
  contactType: string;
  fullName: string;
  nationality: string;
  identificationType: string;
  idNumber: string;
  email: string;
  phone: string;
  /** Edit form only: the saved main email and phone the form was opened on (id and value), to notice a change made meanwhile. */
  emailDetailId?: string;
  emailSaved?: string;
  phoneDetailId?: string;
  phoneSaved?: string;
  purposes: string[];
  /** Edit form only: the ticks the form was opened with, so only a toggled one is saved. */
  purposesSaved?: string[];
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
    emailDetailId: text("emailDetailId"),
    emailSaved: text("emailSaved"),
    phoneDetailId: text("phoneDetailId"),
    phoneSaved: text("phoneSaved"),
    purposes: formData
      .getAll("purposes")
      .map((value) => String(value).trim())
      .filter((value) => value.length > 0),
    purposesSaved: text("purposesSaved").split("|").filter((value) => value.length > 0),
  };
}
