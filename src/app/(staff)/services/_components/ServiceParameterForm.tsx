"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";

import { Button, DateInput, Field, SelectInput, TextInput } from "@/components/ui";
import { asksPastOrFutureDay } from "@/lib/time/asks-past-or-future-day";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { updateServiceParametersAction } from "../actions/update-service-parameters-action";
import type { ActionState } from "../../_shared/action-result";
import type { FieldDefinition } from "../_lib/to-field-definitions";
import { FormError } from "../../_shared/FormError";

// A parameter field with its label, required flag and the value saved for this service ("" when none).
export type ParameterField = FieldDefinition & { label: string; required: boolean; current: string };

export interface ServiceParameterFormProps {
  clientServiceId: string;
  ruleId: string;
  definitions: ParameterField[];
}

// One form per rule. Each field shows its label and the saved value. Blank fields keep the value already saved, so only what is typed is sent.
export function ServiceParameterForm({ clientServiceId, ruleId, definitions }: ServiceParameterFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(updateServiceParametersAction, null);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="work-form">
      <input type="hidden" name="clientServiceId" value={clientServiceId} />
      <input type="hidden" name="ruleId" value={ruleId} />
      {definitions.map((field) => (
        <Field key={field.key} label={<span>{field.label}{field.required ? " (required)" : ""}{field.current ? <span className="mut">{" · Current: " + field.current}</span> : null}</span>}>
          {field.type === "BOOLEAN" ? (
            <SelectInput
              name={"param:" + field.key}
              options={[{ value: "", label: "Keep current" }, { value: "true", label: "Yes" }, { value: "false", label: "No" }]}
            />
          ) : field.type === "ENUM" ? (
            <SelectInput
              name={"param:" + field.key}
              options={[{ value: "", label: "Keep current" }, ...field.options.map((option) => ({ value: option, label: option }))]}
            />
          ) : field.type === "DATE" ? (
            <DateInput name={"param:" + field.key} todayShortcut={!asksPastOrFutureDay(field.label, field.key)} />
          ) : (
            <TextInput
              name={"param:" + field.key}
              type="text"
              inputMode={field.type === "INTEGER" || field.type === "DECIMAL" ? "decimal" : undefined}
              placeholder={field.current ? "Keep current (" + field.current + ")" : "Keep current"}
              maxLength={200}
            />
          )}
          <FieldMessages name={field.key} messages={errors[field.key]} />
        </Field>
      ))}
      <FormError state={state} shownKeys={definitions.map((field) => field.key)} />
      <div className="acts">
        <Button type="submit" disabled={blocked}>Save parameters</Button>
      </div>
    </form>
  );
}
