"use client";

import { useState } from "react";
import { Pill } from "@/components/ui";
import { FieldEditDrawer } from "./FieldEditDrawer";
import type { EditableField, RuleSourceField } from "../_lib/editable-field";
import { builderCellClass } from "../_lib/builder-cell-class";
import { isRefusedInSection } from "@/server/forms/repeat/is-refused-in-section";
import { plainTextLabel } from "../_lib/plain-text-label";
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
  allFields: EditableField[];
  hasAnswers: boolean;
  presets: FormPresetOption[];
  /** The other date questions of the form, which a date rule can count from. */
  dateFields?: { key: string; label: string }[];
}

// One question in the builder list, a clickable row that opens the editor drawer.
export function BuilderFieldRow({ formId, field, isFirst, isLast, earlierFields, allFields, hasAnswers, presets, dateFields = [] }: BuilderFieldRowProps) {
  const [open, setOpen] = useState(false);
  const mapped = field.mapTo ? mappingTargetLabel(field.mapTo as MappingTarget) : null;
  const width = field.isPageBreak ? 100 : (field.layoutWidth ?? 100);
  return (
    <>
      <button type="button" className={"li frm-field " + builderCellClass(field) + (field.sectionTitle ? " frm-rep" : "")} onClick={() => setOpen(true)}>
        <span className="a">
          <b>{plainTextLabel(field.label, field.isPageBreak ? "Next page" : undefined)}</b>
          <span>
            {repeatMarkerLabel(field) ?? FIELD_TYPE_LABEL[field.type]}
            {field.isRequired ? " · Required" : ""}
            {width < 100 ? " · " + width + "% wide" : ""}
            {field.breakBefore && !field.isPageBreak ? " · New row" : ""}
            {field.ruleSummary ? " · " + field.ruleSummary : ""}
          </span>
        </span>
        {field.sectionTitle || field.condition || field.ruleSummary || field.conditionUnsupported || field.noChoices || field.optionProblems?.length || mapped ? (
          <span className="acts">
            {field.sectionTitle ? <Pill tone="grey">{"In " + field.sectionTitle}</Pill> : null}
            {field.sectionTitle && isRefusedInSection(field.type) ? <Pill tone="amber">Not used inside a section</Pill> : null}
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
        allFields={allFields}
        hasAnswers={hasAnswers}
        presets={presets}
        dateFields={dateFields}
        isFirst={isFirst}
        isLast={isLast}
      />
    </>
  );
}
