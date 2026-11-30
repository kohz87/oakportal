import { resourceLabel } from "./resource-label";

export interface IntakeTargetInput {
  resource: string;
  contactName: string | null;
  fields: readonly { fieldKey: string }[];
}

// The record an intake item would change, as the second pill shows it ("New contact", "Company profile"), not where it came from.
// A contact that is not linked yet is "New contact". Items without field rows fall back to the resource name.
export function intakeTargetLabel(item: IntakeTargetInput): string {
  const contact = item.fields.some((field) => field.fieldKey.startsWith("contact."));
  // A delete proposal never removes anything for good: the record goes to the recycle bin and can be restored by a person.
  if (item.fields.some((field) => field.fieldKey.startsWith("delete."))) return "Move to recycle bin";
  // Onboarding proposals use their own prefixes: a company. key would demand an existing linked company.
  if (item.fields.some((field) => field.fieldKey.startsWith("newCompany."))) return "New company";
  if (item.fields.some((field) => field.fieldKey.startsWith("service."))) return "New service";
  if (item.fields.some((field) => field.fieldKey.startsWith("envelope."))) return "Send for signing";
  const company = item.fields.some((field) => field.fieldKey.startsWith("company."));
  if (contact && company) return "Contact and company";
  if (contact) return item.contactName ? "Contact" : "New contact";
  if (company) return "Company profile";
  return resourceLabel(item.resource);
}
