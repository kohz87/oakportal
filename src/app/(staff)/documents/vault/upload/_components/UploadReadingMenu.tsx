"use client";

import { Field, MoreMenu, SelectInput } from "@/components/ui";
import type { UploadOptionsValue } from "../../_components/financial/FinancialUploadOptionsPanel";

export interface UploadReadingMenuProps {
  value: UploadOptionsValue;
  disabled: boolean;
  onChange: (patch: Partial<UploadOptionsValue>) => void;
}

const AI_OPTIONS = [
  { value: "AUTO", label: "Automatic (AI for accounts payable and receivable only)" },
  { value: "AI", label: "Read with AI" },
  { value: "NONE", label: "Upload without AI" },
];

// The "…" menu on the Extraction card: how the files are read. The "Upload without AI extraction" chip sets the same choice.
export function UploadReadingMenu({ value, disabled, onChange }: UploadReadingMenuProps) {
  return (
    <MoreMenu label="More extraction options">
      {() => (
        <Field label="Reading">
          <SelectInput
            options={AI_OPTIONS}
            value={value.aiMode}
            disabled={disabled}
            onChange={(event) => onChange({ aiMode: event.target.value === "AI" ? "AI" : event.target.value === "AUTO" ? "AUTO" : "NONE" })}
          />
        </Field>
      )}
    </MoreMenu>
  );
}
