"use client";

import { Field, SelectInput } from "@/components/ui";
import type { EditableField } from "../_lib/editable-field";
import { MAPPING_SELECT_OPTIONS } from "../../../_lib/mapping-select-options";

// The record-mapping tab of the question panel: where the answer goes on the record. It has no Save of its own.
export function FieldMappingFields({ field }: { field: EditableField }) {
  return (
    <div className="stack">
      <Field label="Record field">
        <SelectInput name="mapTo" options={MAPPING_SELECT_OPTIONS} defaultValue={field.mapTo ?? ""} />
      </Field>
      <p className="foot-note">Answers go to intake first. Nothing on the record changes until someone accepts it.</p>
    </div>
  );
}
