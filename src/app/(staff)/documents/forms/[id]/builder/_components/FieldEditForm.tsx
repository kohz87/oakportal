"use client";

import type { FormEvent } from "react";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { Button } from "@/components/ui";
import type { FormActionState } from "../../../_lib/form-action-state";
import type { EditableField } from "../_lib/editable-field";
import { FieldGeneralFields } from "./FieldGeneralFields";
import { FieldMappingFields } from "./FieldMappingFields";
import { FieldPresetFields } from "./FieldPresetFields";
import type { FormPresetOption } from "./preset-option";

export type FieldEditTab = "general" | "mapping" | "options";

export interface FieldEditFormProps {
  formId: string;
  field: EditableField;
  earlierFields: { key: string; label: string }[];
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
// The browser's own checks run here instead of on submit, so a missing label on a hidden tab opens that tab first.
export function FieldEditForm({ formId, field, earlierFields, presets, tab, onTab, hasOptions, formAction, state, pending }: FieldEditFormProps) {
  const checkFirst = (event: FormEvent<HTMLFormElement>) => {
    const bad = event.currentTarget.querySelector<HTMLInputElement>(":invalid");
    if (!bad) return;
    event.preventDefault();
    const pane = bad.closest<HTMLElement>("[data-tab]")?.dataset.tab as FieldEditTab | undefined;
    if (pane) onTab(pane);
    requestAnimationFrame(() => {
      bad.focus();
      bad.reportValidity();
    });
  };
  return (
    <form action={formAction} onSubmit={checkFirst} noValidate className="stack">
      <input type="hidden" name="formId" value={formId} />
      <input type="hidden" name="fieldId" value={field.id} />
      <input type="hidden" name="originalMapTo" value={field.mapTo ?? ""} />
      <input type="hidden" name="originalPresetId" value={field.presetId ?? ""} />
      <div hidden={tab !== "general"} data-tab="general">
        <FieldGeneralFields field={field} earlierFields={earlierFields} />
      </div>
      <div hidden={tab !== "mapping"} data-tab="mapping">
        <FieldMappingFields field={field} />
      </div>
      {hasOptions ? (
        <div hidden={tab !== "options"} data-tab="options">
          <FieldPresetFields field={field} presets={presets} />
        </div>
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
