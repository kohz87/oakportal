"use client";

import { Field } from "@/components/ui/Field";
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

// Extraction options: the AI model and a note. The reading mode lives in the "…" menu of the card (UploadReadingMenu) and the merge choice is a chip on the upload form.
// It only collects the choices; the upload screen sends them with the files.
export function FinancialUploadOptionsPanel({ models, value, disabled, onChange }: FinancialUploadOptionsPanelProps) {
  const noAi = value.aiMode === "NONE";
  return (
    <div className="stack form-gap">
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
      <Field label="Additional context">
        <TextArea
          rows={3}
          value={value.additionalContext}
          disabled={disabled || noAi}
          placeholder="For example: these are October receipts"
          onChange={(event) => onChange({ additionalContext: event.target.value })}
        />
      </Field>
    </div>
  );
}
