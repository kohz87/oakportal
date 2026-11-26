"use client";

import { useState } from "react";
import { Pill } from "@/components/ui";
import { FieldEditDrawer } from "./FieldEditDrawer";
import { FieldRowActions } from "./FieldRowActions";
import type { EditableField } from "./FieldGeneralForm";
import type { FormPresetOption } from "./preset-option";
import { FIELD_TYPE_LABEL } from "../../../_lib/field-type-label";
import { mappingTargetLabel } from "@/server/forms/mapping-target-label";
import type { MappingTarget } from "@/server/forms/mapping-targets";

export interface BuilderFieldRowProps {
  formId: string;
  field: EditableField;
  isFirst: boolean;
  isLast: boolean;
  earlierFields: { key: string; label: string }[];
  presets: FormPresetOption[];
}

// One question in the builder list. The row opens the editor drawer; the buttons move or remove it.
export function BuilderFieldRow({ formId, field, isFirst, isLast, earlierFields, presets }: BuilderFieldRowProps) {
  const [open, setOpen] = useState(false);
  const mapped = field.mapTo ? mappingTargetLabel(field.mapTo as MappingTarget) : null;
  return (
    <div className="li" style={{ border: "1px solid var(--hair)", background: "var(--card)", flexWrap: "wrap" }}>
      <button type="button" onClick={() => setOpen(true)} style={{ textAlign: "left", background: "none", border: 0, color: "inherit", cursor: "pointer", flex: "1 1 240px", minWidth: 0 }}>
        <span className="a">
          <b>{field.label ?? "Untitled question"}</b>
          <span>
            {FIELD_TYPE_LABEL[field.type]}
            {field.isRequired ? " · Required" : ""}
          </span>
        </span>
      </button>
      <span className="acts" style={{ alignItems: "center" }}>
        {field.condition ? <Pill tone="blue">Condition</Pill> : null}
        {mapped ? <Pill tone="violet">{mapped}</Pill> : null}
      </span>
      <FieldRowActions formId={formId} fieldId={field.id} isFirst={isFirst} isLast={isLast} />
      <FieldEditDrawer
        open={open}
        onClose={() => setOpen(false)}
        formId={formId}
        field={field}
        earlierFields={earlierFields}
        presets={presets}
      />
    </div>
  );
}
