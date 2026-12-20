import { useState, useTransition } from "react";
import { Button, ConfirmDialog, FieldWarning } from "@/components/ui";
import { describeFieldRule } from "@/server/forms/rules/describe-field-rule";
import { removeFieldRuleAction } from "../actions/remove-field-rule-action";
import type { EditableField, RuleSourceField } from "../_lib/editable-field";

export interface UneditableRuleNoticeProps {
  formId: string;
  field: EditableField;
  earlierFields: RuleSourceField[];
  /** What the rule shows or hides, in the words: "question" (default) or "section". */
  subject?: string;
}

// The show or hide rule of a question the editor cannot hold (for example a nested group the editor has no screen for). It
// shows the rule in plain words and offers only Remove, which asks first. Nothing else about the rule can be changed here.
export function UneditableRuleNotice({ formId, field, earlierFields, subject = "question" }: UneditableRuleNoticeProps) {
  const [asking, setAsking] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [removing, startRemoving] = useTransition();
  const questions = earlierFields.map((other) => ({ key: other.key, label: other.label, options: other.choices }));
  const summary = field.ruleSummary ?? describeFieldRule(field.conditionRaw, questions);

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
      {summary ? <p>{summary}</p> : <FieldWarning>The editor cannot show this rule in words.</FieldWarning>}
      <p className="foot-note">The editor cannot change this rule. You can remove it, and the {subject} will then always show.</p>
      <div className="row-center">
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
        <p>The {subject} will always show. This cannot be undone, and unsaved changes in this panel are lost.</p>
      </ConfirmDialog>
    </div>
  );
}
