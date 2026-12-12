"use client";

import { useState, type FormEvent } from "react";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { Button } from "@/components/ui";
import type { FormActionState } from "../../../_lib/form-action-state";
import type { EditableField, RuleSourceField } from "../_lib/editable-field";
import { FieldGeneralFields } from "./FieldGeneralFields";
import { FieldMappingFields } from "./FieldMappingFields";
import { FieldPresetFields } from "./FieldPresetFields";
import type { FormPresetOption } from "./preset-option";

const LABEL_MISSING = "Give the question a label.";

export type FieldEditTab = "general" | "mapping" | "options";

export interface FieldEditFormProps {
  formId: string;
  field: EditableField;
  earlierFields: RuleSourceField[];
  presets: FormPresetOption[];
  /** The tab on show. The others stay in the page, hidden, so what was typed in them is kept when the tab changes. */
  tab: FieldEditTab;
  onTab: (tab: FieldEditTab) => void;
  hasOptions: boolean;
  /** The save, its last result and whether it is running: held by the drawer so a saved message outlives this form's reset. */
  formAction: (formData: FormData) => void;
  state: FormActionState;
  pending: boolean;
}

// One form for the whole question panel, with one Save, so nothing typed on one tab is lost by moving to another.
// The missing box is found here instead of by the browser's pop-up: its tab opens first, focus goes to it, and the message shows on the page
// (beside the Label box when that is the one missing, marked invalid and described by the message).
export function FieldEditForm({ formId, field, earlierFields, presets, tab, onTab, hasOptions, formAction, state, pending }: FieldEditFormProps) {
  const [missing, setMissing] = useState<string | null>(null);
  const labelMissing = missing === LABEL_MISSING;
  const checkFirst = (event: FormEvent<HTMLFormElement>) => {
    const bad = event.currentTarget.querySelector<HTMLInputElement>(":invalid");
    if (!bad) {
      setMissing(null);
      return;
    }
    event.preventDefault();
    setMissing(bad.name === "label" ? LABEL_MISSING : "Fill in the box that is marked with a star.");
    const pane = bad.closest<HTMLElement>("[data-tab]")?.dataset.tab as FieldEditTab | undefined;
    if (pane) onTab(pane);
    requestAnimationFrame(() => bad.focus());
  };
  return (
    <form action={formAction} onSubmit={checkFirst} onInput={() => setMissing(null)} noValidate className="stack">
      <input type="hidden" name="formId" value={formId} />
      <input type="hidden" name="fieldId" value={field.id} />
      <input type="hidden" name="originalMapTo" value={field.mapTo ?? ""} />
      <input type="hidden" name="originalPresetId" value={field.presetId ?? ""} />
      <input type="hidden" name="originalConditionFieldKey" value={field.condition?.fieldKey ?? ""} />
      <input type="hidden" name="originalConditionEquals" value={field.condition?.equals ?? ""} />
      <div hidden={tab !== "general"} data-tab="general">
        <FieldGeneralFields formId={formId} field={field} earlierFields={earlierFields} labelError={labelMissing ? missing : undefined} />
      </div>
      <div hidden={tab !== "mapping"} data-tab="mapping">
        <FieldMappingFields field={field} />
      </div>
      {hasOptions ? (
        <div hidden={tab !== "options"} data-tab="options">
          <FieldPresetFields field={field} presets={presets} />
        </div>
      ) : null}
      {missing && !labelMissing ? (
        <p className="form-error full" role="alert">
          {missing}
        </p>
      ) : null}
      <FormError state={state} />
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending}>
          Save question
        </Button>
      </div>
    </form>
  );
}
