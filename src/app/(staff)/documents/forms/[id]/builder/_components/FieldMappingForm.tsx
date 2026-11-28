"use client";

import { FormError } from "@/app/(staff)/_shared/FormError";
import { useActionState } from "react";
import { Button, Field, SelectInput } from "@/components/ui";
import { setFieldMappingAction } from "../actions/set-field-mapping-action";
import type { FormActionState } from "../../../_lib/form-action-state";
import { MAPPING_SELECT_OPTIONS } from "../../../_lib/mapping-select-options";
import type { EditableField } from "./FieldGeneralForm";

export interface FieldMappingFormProps {
  formId: string;
  field: EditableField;
}

// Where the answer goes on the record. Changes are proposed to intake, never written straight to the record.
export function FieldMappingForm({ formId, field }: FieldMappingFormProps) {
  const [state, formAction, pending] = useActionState<FormActionState, FormData>(setFieldMappingAction, null);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="formId" value={formId} />
      <input type="hidden" name="fieldId" value={field.id} />
      <Field label="Record field">
        <SelectInput name="mapTo" options={MAPPING_SELECT_OPTIONS} defaultValue={field.mapTo ?? ""} />
      </Field>
      <p className="foot-note">Answers go to intake first. Nothing on the record changes until someone accepts it.</p>
      <FormError state={state} />
      <div className="acts">
        <Button type="submit" disabled={pending}>Save mapping</Button>
      </div>
    </form>
  );
}
