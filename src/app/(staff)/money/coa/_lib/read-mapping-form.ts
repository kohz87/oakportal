import { readFormText } from "@/app/(staff)/_shared/read-form-text";

// Mapping fields as the service expects them. Empty external codes and names are null.
export function readMappingForm(formData: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of ["accountId", "companyId", "provider"]) {
    if (formData.has(key)) out[key] = readFormText(formData, key);
  }
  for (const key of ["externalCode", "externalName"]) {
    if (formData.has(key)) out[key] = readFormText(formData, key) || null;
  }
  return out;
}
