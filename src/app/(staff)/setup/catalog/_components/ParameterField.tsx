import { DateInput, Field, SelectInput, TextInput } from "@/components/ui";
import { asksPastOrFutureDay } from "@/lib/time/asks-past-or-future-day";
import type { AttachableRuleParameter } from "../_lib/list-attachable-rules";

export interface ParameterFieldProps {
  parameter: AttachableRuleParameter;
}

const NOT_SET = { value: "", label: "Not set" };

// One parameter default input, shaped by the parameter type.
export function ParameterField({ parameter }: ParameterFieldProps) {
  const name = "param." + parameter.key;
  if (parameter.type === "BOOLEAN") {
    return (
      <Field label={parameter.key}>
        <SelectInput
          name={name}
          defaultValue=""
          options={[NOT_SET, { value: "true", label: "Yes" }, { value: "false", label: "No" }]}
        />
      </Field>
    );
  }
  if (parameter.type === "ENUM") {
    return (
      <Field label={parameter.key}>
        <SelectInput name={name} defaultValue="" options={[NOT_SET, ...parameter.options.map((option) => ({ value: option, label: option }))]} />
      </Field>
    );
  }
  if (parameter.type === "DATE") {
    return (
      <Field label={parameter.key}>
        <DateInput name={name} todayShortcut={!asksPastOrFutureDay(parameter.key)} />
      </Field>
    );
  }
  const numeric = parameter.type === "INTEGER" || parameter.type === "DECIMAL";
  return (
    <Field label={parameter.key}>
      <TextInput name={name} inputMode={numeric ? "decimal" : "text"} placeholder="Not set" autoComplete="off" />
    </Field>
  );
}
