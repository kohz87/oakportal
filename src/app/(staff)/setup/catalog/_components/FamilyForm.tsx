"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useEffect } from "react";
import { Button, Field, TextArea, TextInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { DEFAULT_FAMILY_COLOUR } from "@/server/catalog/default-display-colour";
import { saveFamilyAction } from "../actions/save-family-action";
import { FieldMessages } from "../../../_shared/FieldMessages";

export interface FamilyEditValues {
  id: string;
  code: string;
  name: string;
  description: string | null;
  displayColor: string;
  displayOrder: number;
}

export interface FamilyFormProps {
  family?: FamilyEditValues;
  onDone: () => void;
}

// Create or edit a service family. Errors stay on the form.
export function FamilyForm({ family, onDone }: FamilyFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(saveFamilyAction, null);
  useSavedToast(state, "Family saved");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="svc-form">
      {family ? <input type="hidden" name="familyId" value={family.id} /> : null}
      <Field label="Code">
        <TextInput name="code" required maxLength={100} autoComplete="off" defaultValue={family?.code ?? ""} />
        <FieldMessages name="code" messages={errors.code} />
      </Field>
      <Field label="Name">
        <TextInput name="name" required maxLength={200} defaultValue={family?.name ?? ""} />
        <FieldMessages name="name" messages={errors.name} />
      </Field>
      <Field label="Description">
        <TextArea name="description" rows={2} defaultValue={family?.description ?? ""} />
        <FieldMessages name="description" messages={errors.description} />
      </Field>
      <div className="svc-two">
        <Field label="Colour">
          <TextInput type="color" name="displayColor" defaultValue={(family?.displayColor ?? DEFAULT_FAMILY_COLOUR).toLowerCase()} />
          <FieldMessages name="displayColor" messages={errors.displayColor} />
        </Field>
        <Field label="Display order">
          <TextInput type="number" name="displayOrder" min={0} defaultValue={family?.displayOrder ?? 0} />
          <FieldMessages name="displayOrder" messages={errors.displayOrder} />
        </Field>
      </div>
      <p className="form-error" role="alert">{formSummaryText(state, ["code", "name", "description", "displayColor", "displayOrder"])}</p>
      <div className="acts">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          {family ? "Save family" : "Add family"}
        </Button>
      </div>
    </form>
  );
}
