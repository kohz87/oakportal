"use client";

import { useState, useTransition } from "react";
import { Button, ConfirmDialog, Field, FieldWarning, SelectInput } from "@/components/ui";
import { removeFieldRuleAction } from "../actions/remove-field-rule-action";
import { RuleAnswerField } from "./RuleAnswerField";
import type { EditableField, RuleSourceField } from "../_lib/editable-field";

export interface ImportedRuleFieldsProps {
  formId: string;
  field: EditableField;
  earlierFields: RuleSourceField[];
}

// The imported show or hide rule of one question, in plain words, with the two deliberate changes: replace it with a
// simple condition, or remove it. Saving the other fields of the question keeps the rule.
export function ImportedRuleFields({ formId, field, earlierFields }: ImportedRuleFieldsProps) {
  const [replacing, setReplacing] = useState(false);
  const [conditionKey, setConditionKey] = useState("");
  const [asking, setAsking] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [removing, startRemoving] = useTransition();
  const replaceOptions = [{ value: "", label: "Keep the imported rule" }, ...earlierFields.map((f) => ({ value: f.key, label: f.label }))];

  const remove = () => {
    setRemoveError(null);
    startRemoving(async () => {
      const result = await removeFieldRuleAction(formId, field.id);
      if (result && !result.ok) {
        setRemoveError(result.error);
        return;
      }
      setAsking(false);
    });
  };

  return (
    <div className="stack">
      {field.ruleSummary ? <p>{field.ruleSummary}</p> : null}
      {!field.ruleSummary || field.conditionUnsupported ? (
        <FieldWarning>This question has a show or hide rule that Oakportal cannot check.</FieldWarning>
      ) : null}
      <p className="foot-note">This rule came from the imported form. Saving other changes keeps it.</p>
      {replacing ? (
        <>
          <input type="hidden" name="replaceRule" value="1" />
          <Field label="Show this question when">
            <SelectInput name="conditionFieldKey" options={replaceOptions} value={conditionKey} onChange={(event) => setConditionKey(event.target.value)} />
          </Field>
          {conditionKey ? (
            <RuleAnswerField key={conditionKey} choices={earlierFields.find((f) => f.key === conditionKey)?.choices} />
          ) : null}
        </>
      ) : null}
      <div className="row-center">
        {earlierFields.length > 0 && !replacing ? (
          <Button size="sm" onClick={() => setReplacing(true)}>
            Replace with a simple condition
          </Button>
        ) : null}
        {replacing ? (
          <Button size="sm" onClick={() => { setReplacing(false); setConditionKey(""); }}>
            Cancel
          </Button>
        ) : null}
        <Button size="sm" variant="danger" onClick={() => setAsking(true)}>
          Remove rule
        </Button>
      </div>
      <ConfirmDialog
        open={asking}
        title="Remove this rule?"
        confirmLabel="Remove rule"
        danger
        pending={removing}
        error={removeError}
        onConfirm={remove}
        onCancel={() => setAsking(false)}
      >
        <p>The question will always show. This cannot be undone, and unsaved changes in this panel are lost.</p>
      </ConfirmDialog>
    </div>
  );
}
