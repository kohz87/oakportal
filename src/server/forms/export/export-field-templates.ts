import type { FormField } from "@/generated/prisma/client";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";

// The file-name templates of a form's upload questions, by question key. Questions with no template are left out.
export function exportFieldTemplates(fields: readonly Pick<FormField, "key" | "validation">[]): Map<string, string> {
  const templates = new Map<string, string>();
  for (const field of fields) {
    const template = readFieldValidation(field.validation).uploadFileNameTemplate;
    if (template) templates.set(field.key, template);
  }
  return templates;
}
