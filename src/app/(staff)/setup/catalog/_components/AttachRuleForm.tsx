"use client";

import { codeLabel } from "@/lib/labels/code-label";
import { useState } from "react";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { Button, Field, SelectInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { attachRuleAction } from "../actions/attach-rule-action";
import type { AttachableRule } from "../_lib/list-attachable-rules";
import { FieldMessages } from "../../../_shared/FieldMessages";
import { ParameterField } from "./ParameterField";

export interface AttachRuleFormProps {
  variantId: string;
  rules: readonly AttachableRule[];
}

// Attaches one deadline rule with its parameter defaults. The parameter fields follow the chosen rule.
export function AttachRuleForm({ variantId, rules }: AttachRuleFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(attachRuleAction, null);
  const [chosen, setChosen] = useState(rules[0]?.id ?? "");
  if (rules.length === 0) {
    return <p className="foot-note">Every active deadline rule is already attached to this variant.</p>;
  }
  const current = rules.find((rule) => rule.id === chosen) ?? rules[0];
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="svc-form">
      <h3>Attach a rule</h3>
      <input type="hidden" name="variantId" value={variantId} />
      <Field label="Deadline rule">
        <SelectInput
          name="ruleId"
          value={current.id}
          onChange={(event) => setChosen(event.target.value)}
          options={rules.map((rule) => ({ value: rule.id, label: rules.filter((other) => other.name === rule.name).length > 1 ? rule.name + " · " + codeLabel(rule.code) : rule.name }))}
        />
        <FieldMessages name="ruleId" messages={errors.ruleId} />
      </Field>
      <label className="svc-check">
        <input type="checkbox" name="enabledByDefault" defaultChecked />
        Enabled by default
      </label>
      {current.parameters.length > 0 ? (
        <div className="svc-two">
          {current.parameters.map((parameter) => (
            <ParameterField key={parameter.key} parameter={parameter} />
          ))}
        </div>
      ) : (
        <p className="foot-note">This rule has no parameters.</p>
      )}
      <FieldMessages name="parameterDefaults" messages={errors.parameterDefaults} />
      <p className="form-error" role="alert">{formSummaryText(state, ["ruleId", "parameterDefaults"])}</p>
      <div className="acts">
        <Button type="submit" variant="primary" disabled={blocked}>
          Attach rule
        </Button>
      </div>
    </form>
  );
}
