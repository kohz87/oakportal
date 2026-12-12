"use client";

import { useId, useState } from "react";
import { Field, FieldWarning, SelectInput, TextArea, TextInput } from "@/components/ui";
import type { EditableField, RuleSourceField } from "../_lib/editable-field";
import { repeatMarkerLabel } from "../_lib/repeat-marker-label";
import { ImportedRuleFields } from "./ImportedRuleFields";
import { RuleAnswerField } from "./RuleAnswerField";
import { CHOICE_TYPES, FIELD_TYPE_LABEL } from "../../../_lib/field-type-label";

export interface FieldGeneralFieldsProps {
  /** Needed to remove an imported rule. */
  formId?: string;
  field: EditableField;
  earlierFields: RuleSourceField[];
  /** Shown beside the Label box (and the box marked invalid) when the question was saved with no label. */
  labelError?: string;
}

// The wording tab of the question panel: label, required, the choices for a choice question, and its show or hide rule.
// It has no Save of its own: the panel saves every tab at once.
export function FieldGeneralFields({ formId = "", field, earlierFields, labelError }: FieldGeneralFieldsProps) {
  const labelErrorId = useId();
  const [conditionKey, setConditionKey] = useState(field.condition?.fieldKey ?? "");
  const isChoice = CHOICE_TYPES.includes(field.type);
  const conditionOptions = [{ value: "", label: "Always shown" }, ...earlierFields.map((f) => ({ value: f.key, label: f.label }))];
  // A condition on a question that has since moved or gone stays an option, or the box would read "Always shown" and a save would erase it.
  const savedKey = field.condition?.fieldKey;
  if (savedKey && !earlierFields.some((f) => f.key === savedKey)) conditionOptions.push({ value: savedKey, label: "A question that is no longer above this one" });
  return (
    <div className="stack">
      <p className="foot-note">{repeatMarkerLabel(field) ?? FIELD_TYPE_LABEL[field.type]}</p>
      <Field label="Label">
        <TextInput name="label" required maxLength={200} defaultValue={field.label ?? ""} aria-invalid={labelError ? true : undefined} aria-describedby={labelError ? labelErrorId : undefined} />
        {labelError ? (
          <span id={labelErrorId} className="foot-note" role="alert">
            {labelError}
          </span>
        ) : null}
      </Field>
      <label className="field row-center">
        <input type="checkbox" name="isRequired" defaultChecked={field.isRequired} /> Required
      </label>
      {isChoice ? (
        <>
          <Field label="Choices, one per line">
            <TextArea name="choices" rows={5} defaultValue={field.choices.join("\n")} />
          </Field>
          {field.noChoices ? <FieldWarning>This question has no choices, so clients cannot answer it and it is not treated as required. Add the choices here.</FieldWarning> : null}
          {field.optionProblems?.map((problem) => <FieldWarning key={problem}>{problem}</FieldWarning>)}
          {field.preselectedChoices?.length ? <p className="foot-note">Already selected for the client: {field.preselectedChoices.join(", ")}</p> : null}
          {field.lockedChoices?.length ? <p className="foot-note">Always ticked, the client cannot untick: {field.lockedChoices.join(", ")}</p> : null}
          <p className="foot-note">
            {field.rewordKeepsValue
              ? "Changing one line in place rewords that choice, so earlier answers and rules stay with it. For a different choice, add it as a new line and save, then remove the old one."
              : "A reworded line counts as a new choice, so earlier answers and rules keep the old wording."}
          </p>
        </>
      ) : null}
      {field.hasImportedRule ? (
        <ImportedRuleFields formId={formId} field={field} earlierFields={earlierFields} />
      ) : (
        <>
          {field.conditionUnsupported ? <FieldWarning>This question&apos;s show or hide rule points at a question that is no longer on the form.</FieldWarning> : null}
          {earlierFields.length > 0 ? (
            <>
              <Field label="Show this question when">
                <SelectInput name="conditionFieldKey" options={conditionOptions} value={conditionKey} onChange={(event) => setConditionKey(event.target.value)} />
              </Field>
              {conditionKey ? (
                <RuleAnswerField
                  key={conditionKey}
                  choices={earlierFields.find((f) => f.key === conditionKey)?.choices}
                  defaultValue={conditionKey === field.condition?.fieldKey ? field.condition.equals : ""}
                />
              ) : null}
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
