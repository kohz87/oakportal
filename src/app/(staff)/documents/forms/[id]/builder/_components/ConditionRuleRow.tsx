import { Button, Field, SelectInput } from "@/components/ui";
import type { ConditionOperator, ConditionRule } from "@/server/forms/rules/condition-model";
import type { RuleSourceField } from "../_lib/editable-field";
import { ConditionValueInput } from "./ConditionValueInput";

export interface ConditionRuleRowProps {
  groupNumber: number;
  ruleNumber: number;
  rule: ConditionRule;
  /** Only the questions above this one can be read by a condition. */
  earlierFields: RuleSourceField[];
  onChange: (partial: Partial<ConditionRule>) => void;
  onRemove: () => void;
}

const OPERATOR_OPTIONS: { value: ConditionOperator; label: string }[] = [
  { value: "equals", label: "is" },
  { value: "not_equals", label: "is not" },
  { value: "contains", label: "contains" },
  { value: "is_empty", label: "is empty" },
  { value: "not_empty", label: "is not empty" },
  { value: "is_visible", label: "is shown" },
  { value: "is_not_visible", label: "is not shown" },
];

const NO_VALUE_OPERATORS: readonly ConditionOperator[] = ["is_empty", "not_empty", "is_visible", "is_not_visible"];

// One condition in a group: the question (earlier ones only), how it is checked, and the answer when the check needs one.
// The three fields wrap to one column on a phone (condition-row in forms.css).
export function ConditionRuleRow({ groupNumber, ruleNumber, rule, earlierFields, onChange, onRemove }: ConditionRuleRowProps) {
  const where = `condition ${ruleNumber} in group ${groupNumber}`;
  const source = earlierFields.find((field) => field.key === rule.fieldKey);
  // A saved question that is no longer above this one stays listed, or the box would show another question and a save would change the rule.
  const questionOptions = earlierFields.map((field) => ({ value: field.key, label: field.label }));
  if (!source) questionOptions.push({ value: rule.fieldKey, label: "A question that is no longer above this one" });
  // A tick-boxes answer is a list, which "is" never matches (Oakcloud compares it as a whole), so only a rule that already says
  // "is" keeps it there, and "contains" reads "includes".
  const operatorOptions = OPERATOR_OPTIONS.flatMap((option) => {
    if (!source?.multiple) return [option];
    if (option.value === "equals") return rule.operator === "equals" ? [{ ...option, label: rule.simple ? "includes" : option.label }] : [];
    if (option.value === "not_equals") return rule.operator === "not_equals" ? [option] : [];
    return [option.value === "contains" ? { ...option, label: "includes" } : option];
  });
  const needsValue = !NO_VALUE_OPERATORS.includes(rule.operator);

  return (
    <div className="condition-row">
      <Field label="Question">
        <SelectInput aria-label={`Question for ${where}`} value={rule.fieldKey} options={questionOptions} onChange={(event) => {
          const next = earlierFields.find((field) => field.key === event.target.value);
          // Moving a rule that says "is" onto a tick-boxes question makes it "includes", the check that can match a list.
          onChange({ fieldKey: event.target.value, ...(next?.multiple && rule.operator === "equals" && !rule.simple ? { operator: "contains" as const } : {}) });
        }}
      />
      </Field>
      <Field label="Condition">
        <SelectInput
          aria-label={`Check for ${where}`}
          value={rule.operator}
          options={operatorOptions}
          onChange={(event) => {
            const picked = OPERATOR_OPTIONS.find((option) => option.value === event.target.value);
            if (picked) onChange({ operator: picked.value });
          }}
        />
      </Field>
      {needsValue ? (
        <Field label="Answer">
          <ConditionValueInput label={`Answer for ${where}`} value={rule.value} choices={source?.choices} onChange={(value) => onChange({ value })} />
        </Field>
      ) : null}
      <Button size="sm" variant="ghost" aria-label={`Remove ${where}`} onClick={onRemove}>
        Remove
      </Button>
    </div>
  );
}
