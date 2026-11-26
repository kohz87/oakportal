import type { ContactFormValues } from "./read-contact-form";

export interface DetailInput {
  detailType: "EMAIL" | "PHONE";
  value: string;
  purposes: string[];
  isPrimary: boolean;
}

// Email and phone typed on the create form, as details for createContact. Blank values are skipped.
export function toDetailInputs(values: ContactFormValues): DetailInput[] {
  const inputs: DetailInput[] = [];
  if (values.email) {
    inputs.push({ detailType: "EMAIL", value: values.email, purposes: values.purposes, isPrimary: true });
  }
  if (values.phone) {
    inputs.push({ detailType: "PHONE", value: values.phone, purposes: values.purposes, isPrimary: true });
  }
  return inputs;
}
