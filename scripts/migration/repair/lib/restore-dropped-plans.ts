import { CRM_SPECS } from "../../migrate/modules/crm/crm-specs";
import { FORMS_SPECS } from "../../migrate/modules/forms/forms-specs";
import type { SourceRow, TableSpec } from "../../migrate/engine/types";

export interface RestorePlan {
  spec: TableSpec;
  // The row's own link that proves it belongs to this workspace: the form of a question, the contact of a note.
  parent: { field: string; model: string; spec: TableSpec };
  // Only rows of the kind the old import lost.
  wanted: (row: SourceRow) => boolean;
  // The unique key besides the id, as target fields.
  keyFields: string[] | null;
}

const specFor = (list: TableSpec[], target: string): TableSpec => {
  const found = list.find((s) => s.target === target);
  if (!found) throw new Error("No import spec for " + target);
  return found;
};

// What the import skipped before it copied lists ahead of questions and contacts ahead of notes.
export const RESTORE_PLANS: RestorePlan[] = [
  {
    spec: specFor(FORMS_SPECS, "FormField"),
    parent: { field: "formId", model: "Form", spec: specFor(FORMS_SPECS, "Form") },
    wanted: (row) => row.optionPresetId !== null && row.optionPresetId !== undefined,
    keyFields: ["formId", "key"],
  },
  {
    spec: specFor(CRM_SPECS, "NoteTab"),
    parent: { field: "contactId", model: "Contact", spec: specFor(CRM_SPECS, "Contact") },
    wanted: (row) => row.contactId !== null && row.contactId !== undefined,
    keyFields: null,
  },
];
