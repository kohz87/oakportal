import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import type { AutomationRule } from "@/server/automations/automation-conditions-schema";

export interface ConditionSubject {
  key: string;
  label: string;
  options?: readonly { value: string; label: string }[];
}

export interface AutomationConditionRowProps {
  groupNumber: number;
  ruleNumber: number;
  rule: AutomationRule;
  // What can be checked, by the condition's own field name (ID number questions are left out). With options, the value is chosen from them.
  questions: readonly ConditionSubject[];
  // ID number questions, to name a saved rule on one.
  idQuestions?: { key: string; label: string }[];
  readOnly: boolean;
  onChange: (patch: Partial<AutomationRule>) => void;
  onRemove: () => void;
}

const OPERATORS: { value: AutomationRule["operator"]; label: string }[] = [
  { value: "equals", label: "is" },
  { value: "not_equals", label: "is not" },
  { value: "contains", label: "contains" },
  { value: "is_empty", label: "is empty" },
  { value: "not_empty", label: "is not empty" },
];

const NO_ANSWER: readonly AutomationRule["operator"][] = ["is_empty", "not_empty"];

// One condition in a group: the question (or company detail), how it is checked, and the answer or value when the check needs one. A question no longer on the form stays
// listed, so saving never changes which question the rule checks.
export function AutomationConditionRow({ groupNumber, ruleNumber, rule, questions, idQuestions = [], readOnly, onChange, onRemove }: AutomationConditionRowProps) {
  const where = "condition " + ruleNumber + " in group " + groupNumber;
  const key = rule.fieldKey;
  const chosen = questions.find((question) => question.key === key);
  const options = questions.map((question) => ({ value: question.key, label: question.label }));
  if (!chosen) {
    const idQuestion = idQuestions.find((question) => question.key === key);
    options.push({ value: key, label: idQuestion ? idQuestion.label + " (an ID number, which cannot be checked)" : "A question that is no longer on the form" });
  }
  return (
    <div className="condition-row">
      <Field label={chosen?.options ? "Company detail" : "Question"}>
        <SelectInput aria-label={"Question for " + where} disabled={readOnly} value={key} options={options} onChange={(event) => onChange({ fieldKey: event.target.value, value: "" })} />
      </Field>
      <Field label="Condition">
        <SelectInput
          aria-label={"Check for " + where}
          disabled={readOnly}
          value={rule.operator}
          // A value from a list is either the same or not.
          options={chosen?.options ? OPERATORS.filter((operator) => operator.value === "equals" || operator.value === "not_equals" || operator.value === rule.operator) : OPERATORS}
          onChange={(event) => onChange({ operator: event.target.value as AutomationRule["operator"] })}
        />
      </Field>
      {NO_ANSWER.includes(rule.operator) ? null : chosen?.options ? (
        <Field label="Value">
          <SelectInput
            aria-label={"Value for " + where}
            disabled={readOnly}
            value={rule.value ?? ""}
            options={[{ value: "", label: "Choose a value" }, ...chosen.options]}
            onChange={(event) => onChange({ value: event.target.value })}
          />
        </Field>
      ) : (
        <Field label="Answer">
          <TextInput aria-label={"Answer for " + where} disabled={readOnly} value={rule.value ?? ""} maxLength={2000} onChange={(event) => onChange({ value: event.target.value })} />
        </Field>
      )}
      {readOnly ? null : (
        <Button size="sm" variant="ghost" aria-label={"Remove " + where} onClick={onRemove}>
          Remove
        </Button>
      )}
    </div>
  );
}
