import { Field, SelectInput, type SelectOption } from "@/components/ui";
import type { StageSettingOptions } from "@/server/pipelines/load-stage-setting-options";
import { formChoiceLabel } from "../../_lib/form-choice-label";

export interface FormChoiceFieldProps {
  forms: StageSettingOptions["forms"] | null; // null while loading
  savedId: string; // "" when none
}

// The stage's form picker. The saved choice is an option from the first paint, so it stays selected while the list loads
// (the select mounts before the options arrive, and defaultValue is applied only at mount).
export function FormChoiceField({ forms, savedId }: FormChoiceFieldProps) {
  const options: SelectOption[] = [{ value: "", label: "Choose a form" }];
  for (const form of forms ?? []) options.push({ value: form.id, label: formChoiceLabel(form) });
  if (savedId && !(forms ?? []).some((form) => form.id === savedId)) {
    options.push({ value: savedId, label: forms === null ? "Saved form" : "Saved form (no longer available)" });
  }
  return (
    <Field label="Form to send to the company's contact">
      <SelectInput name="cfg_formId" defaultValue={savedId} options={options} />
    </Field>
  );
}
