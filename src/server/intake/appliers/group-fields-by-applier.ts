import { CONTACT_KEY_PREFIX } from "./field-keys";
import { newContactApplier } from "./new-contact-applier";
import { NEW_CONTACT_PREFIX } from "./new-contact-field-keys";
import { resolveFieldApplier } from "./resolve-field-applier";
import type { FieldForApply, IntakeApplier } from "./intake-applier";

export interface FieldGroup {
  applier: IntakeApplier;
  fields: FieldForApply[];
}

export interface GroupedFields {
  groups: FieldGroup[];
  unclaimed: FieldForApply[];
}

// Splits accepted fields by the applier that writes them. Fields no applier claims are returned as unclaimed.
export function groupFieldsByApplier(fields: readonly FieldForApply[]): GroupedFields {
  const groups = new Map<string, FieldGroup>();
  const unclaimed: FieldForApply[] = [];
  // When a new contact is being made, the mapped contact fields are part of it: there is no other contact to write them to.
  const makesContact = fields.some((field) => field.fieldKey === NEW_CONTACT_PREFIX + "fullName");
  for (const field of fields) {
    const applier = makesContact && field.fieldKey.startsWith(CONTACT_KEY_PREFIX) ? newContactApplier : resolveFieldApplier(field.fieldKey);
    if (!applier) {
      unclaimed.push(field);
      continue;
    }
    const group = groups.get(applier.id) ?? { applier, fields: [] };
    group.fields.push(field);
    groups.set(applier.id, group);
  }
  return { groups: [...groups.values()], unclaimed };
}
