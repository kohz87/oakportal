import { formValue } from "./form-value";
import { formValues } from "./form-values";

// The partial update a vault form sends: only the fields the form had on it (a hidden or visible input of that name).
// A field the form did not have stays out, so the save leaves it as it is. A blank category, sub-category or company means "none".
export function vaultUpdateInput(formData: FormData, documentId: string): Record<string, unknown> {
  const input: Record<string, unknown> = { documentId };
  if (formData.has("name")) input.name = formData.get("name") ?? "";
  if (formData.has("category")) input.category = formValue(formData, "category");
  if (formData.has("subCategory")) input.subCategory = formValue(formData, "subCategory");
  if (formData.has("companyId")) input.companyId = formValue(formData, "companyId");
  // Checkboxes send nothing when none is ticked, so the details form adds a marker field that says the list was shown.
  if (formData.has("contactIds") || formData.has("contactIdsShown")) input.contactIds = formValues(formData, "contactIds");
  return input;
}
