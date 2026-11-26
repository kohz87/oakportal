import { readFormText } from "@/app/(staff)/_shared/read-form-text";

// Reads the account form. A field that is not in the form (disabled, for a system account) is left out, so an
// update does not clear it. Empty optional selects are null. Yes/no selects become booleans.
export function readAccountForm(formData: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of ["code", "name", "accountType", "status"]) {
    if (formData.has(key)) out[key] = readFormText(formData, key);
  }
  if (formData.has("description")) out.description = readFormText(formData, "description") || null;
  for (const key of ["parentId", "companyId"]) {
    if (formData.has(key)) out[key] = readFormText(formData, key) || null;
  }
  if (formData.has("sortOrder")) out.sortOrder = Number(readFormText(formData, "sortOrder") || "0");
  for (const key of ["isHeader", "isTaxApplicable"]) {
    if (formData.has(key)) out[key] = readFormText(formData, key) === "yes";
  }
  return out;
}
