"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui";
import { CHOICE_TYPES } from "../../../_lib/field-type-label";
import { FieldGeneralForm, type EditableField } from "./FieldGeneralForm";
import { FieldMappingForm } from "./FieldMappingForm";
import { FieldPresetForm } from "./FieldPresetForm";
import { FieldRowActions } from "./FieldRowActions";
import type { FormPresetOption } from "./preset-option";

export interface FieldEditDrawerProps {
  open: boolean;
  onClose: () => void;
  formId: string;
  field: EditableField | null;
  earlierFields: { key: string; label: string }[];
  presets: FormPresetOption[];
  isFirst: boolean;
  isLast: boolean;
}

type DrawerTab = "general" | "mapping" | "options";

// The drawer that edits one question, in tabs: wording and rules (with move and remove), the record mapping, and the
// option list for choice questions.
export function FieldEditDrawer({ open, onClose, formId, field, earlierFields, presets, isFirst, isLast }: FieldEditDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>("general");
  if (!field) return null;
  const tabs: [DrawerTab, string][] = [["general", "General"], ["mapping", "Record mapping"]];
  if (CHOICE_TYPES.includes(field.type)) tabs.push(["options", "Options"]);
  return (
    <Drawer open={open} onClose={onClose} label={"Edit " + (field.label ?? "question")}>
      <div className="card-h">
        <h2>{field.label ?? "Question"}</h2>
        <button type="button" className="btn sm" onClick={onClose}>Close</button>
      </div>
      <div className="tabs" role="tablist">
        {tabs.map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value} className={tab === value ? "on" : undefined} onClick={() => setTab(value)}>
            {label}
          </button>
        ))}
      </div>
      {tab === "general" ? (
        <>
          <FieldGeneralForm formId={formId} field={field} earlierFields={earlierFields} />
          <FieldRowActions formId={formId} fieldId={field.id} isFirst={isFirst} isLast={isLast} />
        </>
      ) : null}
      {tab === "mapping" ? <FieldMappingForm formId={formId} field={field} /> : null}
      {tab === "options" ? <FieldPresetForm formId={formId} field={field} presets={presets} /> : null}
    </Drawer>
  );
}
