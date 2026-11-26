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
  for (const field of fields) {
    const applier = resolveFieldApplier(field.fieldKey);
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
