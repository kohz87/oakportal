"use client";

import { useState } from "react";
import { Pill } from "@/components/ui";
import { FieldEditDrawer } from "./FieldEditDrawer";
import type { EditableField, RuleSourceField } from "../_lib/editable-field";
import { repeatMarkerLabel } from "../_lib/repeat-marker-label";
import type { FormPresetOption } from "./preset-option";
import { FIELD_TYPE_LABEL } from "../../../_lib/field-type-label";
import { mappingTargetLabel } from "@/server/forms/mapping-target-label";
import type { MappingTarget } from "@/server/forms/mapping-targets";

export interface BuilderFieldRowProps {
  formId: string;
  field: EditableField;
  isFirst: boolean;
  isLast: boolean;
  earlierFields: RuleSourceField[];
  presets: FormPresetOption[];
}

// One question in the builder list, a clickable row that opens the editor drawer.
export function BuilderFieldRow({ formId, field, isFirst, isLast, earlierFields, presets }: BuilderFieldRowProps) {
  const [open, setOpen] = useState(false);
  const mapped = field.mapTo ? mappingTargetLabel(field.mapTo as MappingTarget) : null;
  return (
    <>
      <button type="button" className="li frm-field" onClick={() => setOpen(true)}>
        <span className="a">
          <b>{field.label ?? "Untitled question"}</b>
          <span>
            {repeatMarkerLabel(field) ?? FIELD_TYPE_LABEL[field.type]}
            {field.isRequired ? " · Required" : ""}
            {field.ruleSummary ? " · " + field.ruleSummary : ""}
          </span>
        </span>
        {field.condition || field.ruleSummary || field.conditionUnsupported || field.noChoices || field.optionProblems?.length || mapped ? (
          <span className="acts">
            {field.condition || field.ruleSummary ? <Pill tone="blue">Condition</Pill> : null}
            {field.conditionUnsupported ? <Pill tone="amber">Rule needs attention</Pill> : null}
            {field.noChoices ? <Pill tone="amber">No choices</Pill> : null}
            {field.optionProblems?.length ? <Pill tone="amber">Choices need attention</Pill> : null}
            {mapped ? <Pill tone="violet">{mapped}</Pill> : null}
          </span>
        ) : null}
      </button>
      <FieldEditDrawer
        open={open}
        onClose={() => setOpen(false)}
        formId={formId}
        field={field}
        earlierFields={earlierFields}
        presets={presets}
        isFirst={isFirst}
        isLast={isLast}
      />
    </>
  );
}
