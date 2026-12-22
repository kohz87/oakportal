"use client";

import { Field, SelectInput, TextInput } from "@/components/ui";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { SectionRule } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { ruleAnswerOptions } from "../_lib/rule-answer-options";
import { ruleAnswers } from "../_lib/rule-answers";

export interface RuleAnswerFieldsProps {
  rule: SectionRule;
  doc: TiptapNode;
  specs: readonly FieldSpec[];
  onChange: (rule: SectionRule) => void;
}

const TESTS = [
  { value: "truthy", label: "Anything but No or blank" },
  { value: "equals", label: "Exactly this" },
  { value: "notEquals", label: "Anything except this" },
];
const NOTE = <span className="foot-note">A person&apos;s own tick always wins over the rule.</span>;

// The answer that turns a section on: picked from the field's own answers when it has a fixed list, else a test with the words to compare.
export function RuleAnswerFields({ rule, doc, specs, onChange }: RuleAnswerFieldsProps) {
  const answers = ruleAnswers(rule.field, specs, doc);
  if (answers) {
    const { rules, options, chosen } = ruleAnswerOptions(rule, answers);
    return (
      <Field label="when the answer is">
        <SelectInput value={chosen} options={options} onChange={(event) => onChange(rules[Number(event.target.value)] ?? rule)} />
        {NOTE}
      </Field>
    );
  }
  const typed = rule.op === "truthy" ? "" : rule.value;
  return (
    <>
      <Field label="when the answer is">
        <SelectInput
          value={rule.op}
          options={TESTS}
          onChange={(event) => {
            const op = event.target.value as SectionRule["op"];
            onChange(op === "truthy" ? { field: rule.field, op } : { field: rule.field, op, value: typed });
          }}
        />
        {rule.op === "truthy" ? NOTE : null}
      </Field>
      {rule.op === "truthy" ? null : (
        <Field label="Answer to compare">
          <TextInput value={rule.value} maxLength={500} onChange={(event) => onChange({ ...rule, value: event.target.value })} />
          <span className="foot-note">Write it exactly as it prints. A person&apos;s own tick always wins over the rule.</span>
        </Field>
      )}
    </>
  );
}
