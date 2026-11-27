import { formValue } from "./form-value";

export interface ReadingFormValues {
  vendorName: string | null;
  documentNumber: string | null;
  documentDate: string | null;
  total: string | null;
}

// The four reading values of the Extracted form, as typed (prefix "") or as they were when the form loaded ("loaded").
export function readingFormValues(formData: FormData, prefix: "" | "loaded"): ReadingFormValues {
  const key = (name: string) => (prefix === "" ? name : "loaded" + name[0]!.toUpperCase() + name.slice(1));
  return {
    vendorName: formValue(formData, key("vendorName")),
    documentNumber: formValue(formData, key("documentNumber")),
    documentDate: formValue(formData, key("documentDate")),
    total: formValue(formData, key("amount")),
  };
}
