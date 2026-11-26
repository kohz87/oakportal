"use client";

import { Field } from "@/components/ui/Field";
import { SelectInput } from "@/components/ui/SelectInput";
import { TextArea } from "@/components/ui/TextArea";
import type { FinancialModelOptions } from "@/server/vault/financial/financial-types";
import { FinancialModelSelect } from "./FinancialModelSelect";

export interface UploadOptionsValue {
  aiMode: "AUTO" | "AI" | "NONE";
  model: string;
  additionalContext: string;
  merge: boolean;
}

export interface FinancialUploadOptionsPanelProps {
  models: FinancialModelOptions;
  value: UploadOptionsValue;
  disabled?: boolean;
  onChange: (patch: Partial<UploadOptionsValue>) => void;
}

const AI_OPTIONS = [
  { value: "AUTO", label: "Automatic (AI for accounts payable and receivable only)" },
  { value: "AI", label: "Read with AI" },
  { value: "NONE", label: "Upload without AI" },
];

// Upload options: read with AI (automatic for bills and invoices, or on request; choose the model, add a note) or upload without AI, and merge several files into one
// document. It only collects the choices; the upload screen sends them with the files.
export function FinancialUploadOptionsPanel({ models, value, disabled, onChange }: FinancialUploadOptionsPanelProps) {
  const noAi = value.aiMode === "NONE";
  return (
    <div className="stack">
      <Field label="Reading">
        <SelectInput
          options={AI_OPTIONS}
          value={value.aiMode}
          disabled={disabled}
          onChange={(event) => onChange({ aiMode: event.target.value === "AI" ? "AI" : event.target.value === "AUTO" ? "AUTO" : "NONE" })}
        />
      </Field>
      <Field label="AI model">
        <FinancialModelSelect
          name="model"
          models={models.models}
          defaultModel={models.defaultModel}
          value={value.model}
          disabled={disabled || noAi}
          onChange={(model) => onChange({ model })}
        />
      </Field>
      <Field label="Extra context (optional)">
        <TextArea
          rows={3}
          value={value.additionalContext}
          disabled={disabled || noAi}
          placeholder="For example: amounts are in SGD, or this is a bill from our landlord"
          onChange={(event) => onChange({ additionalContext: event.target.value })}
        />
      </Field>
      <label className="field">
        <input type="checkbox" checked={value.merge} disabled={disabled} onChange={(event) => onChange({ merge: event.target.checked })} />
        Merge the files into one document (PDF, PNG and JPEG only, at most 28 MB together)
      </label>
    </div>
  );
}
