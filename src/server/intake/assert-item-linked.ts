import { ValidationError } from "@/lib/errors";
import { intakeLinkNeeds } from "./intake-link-needs";

// Refuses to apply fields to a record the item is not linked to yet, with a message that says what to link.
export function assertItemLinked(
  fields: readonly { fieldKey: string; decision: string }[],
  links: { companyId: string | null; contactId: string | null },
): void {
  const needs = intakeLinkNeeds(fields);
  if (needs.company && !links.companyId) throw new ValidationError("Link this item to a company before applying it.");
  if (needs.contact && !links.contactId) throw new ValidationError("Link this item to a contact before applying it.");
}
