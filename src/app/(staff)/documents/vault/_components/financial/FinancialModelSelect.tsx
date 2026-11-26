"use client";

import { SelectInput } from "@/components/ui/SelectInput";

export interface FinancialModelSelectProps {
  name: string;
  models: string[];
  defaultModel: string | null;
  value: string;
  disabled?: boolean;
  onChange: (model: string) => void;
}

// The AI model picker. It offers only the models the AI connector has enabled; with none, it says so.
export function FinancialModelSelect({ name, models, defaultModel, value, disabled, onChange }: FinancialModelSelectProps) {
  if (models.length === 0) {
    return <SelectInput name={name} options={[{ value: "", label: "No AI connector set up" }]} value="" disabled onChange={() => undefined} />;
  }
  return (
    <SelectInput
      name={name}
      disabled={disabled}
      value={value || defaultModel || models[0] || ""}
      options={models.map((model) => ({ value: model, label: model === defaultModel ? model + " (default)" : model }))}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
