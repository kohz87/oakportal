"use client";

import { Drawer } from "@/components/ui";
import { FieldGeneralForm, type EditableField } from "./FieldGeneralForm";
import { FieldMappingForm } from "./FieldMappingForm";
import { FieldPresetForm } from "./FieldPresetForm";
import type { FormPresetOption } from "./preset-option";

export interface FieldEditDrawerProps {
  open: boolean;
  onClose: () => void;
  formId: string;
  field: EditableField | null;
  earlierFields: { key: string; label: string }[];
  presets: FormPresetOption[];
}

// The drawer that edits one question: wording and rules, the record mapping, and the option list for choice questions.
export function FieldEditDrawer({ open, onClose, formId, field, earlierFields, presets }: FieldEditDrawerProps) {
  if (!field) return null;
  return (
    <Drawer open={open} onClose={onClose} label={"Edit " + (field.label ?? "question")}>
      <div className="card-h">
        <h2>{field.label ?? "Question"}</h2>
        <button type="button" className="btn sm" onClick={onClose}>Close</button>
      </div>
      <FieldGeneralForm formId={formId} field={field} earlierFields={earlierFields} />
      <FieldMappingForm formId={formId} field={field} />
      <FieldPresetForm formId={formId} field={field} presets={presets} />
    </Drawer>
  );
}
