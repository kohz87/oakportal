"use client";

import { useId } from "react";
import { Field, FieldWarning, TextArea, TextInput, TogglePill } from "@/components/ui";
import type { EditableField } from "../_lib/editable-field";
import type { FieldSetup } from "../_lib/field-setup";
import { repeatMarkerLabel } from "../_lib/repeat-marker-label";
import { FieldChoiceSettings } from "./FieldChoiceSettings";
import { FieldOptionEditor } from "./FieldOptionEditor";
import { InfoBlockFields } from "./InfoBlockFields";
import type { FormPresetOption } from "./preset-option";
import { CHOICE_TYPES, FIELD_TYPE_LABEL } from "../../../_lib/field-type-label";

export interface FieldGeneralFieldsProps {
  field: EditableField;
  /** The setup being edited (the information block box reads and changes it). */
  setup?: FieldSetup;
  onSetup?: (change: Partial<FieldSetup>) => void;
  /** Shown beside the Label box (and the box marked invalid) when the question was saved with no label. */
  labelError?: string;
  /** The saved option lists, so a question linked to one can name it. */
  presets?: FormPresetOption[];
}

// The wording tab of the question panel: label, required, and the choices for a choice question; an information block gets
// its editor here instead. The show or hide rule has its own tab. It has no Save of its own: the panel saves every tab at once.
export function FieldGeneralFields({ field, setup, onSetup, labelError, presets = [] }: FieldGeneralFieldsProps) {
  const linkedList = field.linkedPresetId ? presets.find((preset) => preset.id === field.linkedPresetId) : undefined;
  const linkedPreset = field.linkedPresetId ? { name: linkedList?.name ?? "a list that was deleted", optionCount: linkedList?.optionCount ?? null } : null;
  const labelErrorId = useId();
  const isChoice = CHOICE_TYPES.includes(field.type);
  const isInfo = field.type === "PARAGRAPH";
  const infoType = setup?.info.inputType ?? null;
  // The label of an information block is its text only for a heading or the main header of an FAQ (and for a paragraph with no
  // type yet); a text, image or link block keeps its content elsewhere, so it has no label box.
  const labelShown = !isInfo || infoType === null || infoType.startsWith("info_heading_") || infoType === "info_faq";
  const labelRequired = !isInfo && field.type !== "PAGE_BREAK" && field.type !== "HIDDEN";
  const labelName = infoType === "info_faq" ? "Main header" : infoType?.startsWith("info_heading_") ? "Heading text" : "Label";
  return (
    <div className="stack">
      <p className="foot-note">{repeatMarkerLabel(field) ?? FIELD_TYPE_LABEL[field.type]}</p>
      {labelShown ? (
        <Field label={labelName}>
          {infoType === "info_faq" ? (
            <TextArea name="label" rows={2} maxLength={1000} defaultValue={field.label ?? ""} />
          ) : (
            <TextInput name="label" required={labelRequired} maxLength={1000} defaultValue={field.label ?? ""} aria-invalid={labelError ? true : undefined} aria-describedby={labelError ? labelErrorId : undefined} />
          )}
          {labelError ? (
            <span id={labelErrorId} className="foot-note" role="alert">
              {labelError}
            </span>
          ) : null}
        </Field>
      ) : null}
      <TogglePill name="isRequired" label="Required" defaultChecked={field.isRequired} />
      {isInfo && setup && onSetup ? <InfoBlockFields field={field} setup={setup} update={onSetup} /> : null}
      {isChoice ? (
        <>
          <FieldOptionEditor field={{ type: field.type, optionDrafts: field.optionDrafts ?? [], linkedPreset: linkedPreset }} />
          {field.noChoices ? <FieldWarning>This question has no choices, so clients cannot answer it and it is not treated as required. Add the choices here.</FieldWarning> : null}
          {field.optionProblems?.map((problem) => <FieldWarning key={problem}>{problem}</FieldWarning>)}
          {field.choiceSettings ? (
            <FieldChoiceSettings
              field={{
                type: field.type,
                choiceLayout: field.choiceSettings.layout,
                choiceInlineRight: field.choiceSettings.inlineRight,
                choiceMinSelected: field.choiceSettings.minSelected,
                choiceAllowCustom: field.choiceSettings.allowCustom,
              }}
            />
          ) : null}
        </>
      ) : null}
    </div>
  );
}
