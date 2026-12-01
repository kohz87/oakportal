"use client";

import { Card, EmptyState, Field, Pill, TextArea, TextInput } from "@/components/ui";
import { fieldLabel } from "../_lib/field-label";
import { isDateKey } from "../_lib/is-date-key";

export interface WizardMasterStepProps {
  keys: string[];
  values: Record<string, string>;
  missing: string[];
  onChange: (key: string, value: string) => void;
}

// Step 3: values the batch needs once, for every company. Company details are filled in from the client record.
export function WizardMasterStep({ keys, values, missing, onChange }: WizardMasterStepProps) {
  if (keys.length === 0) {
    return (
      <Card title="Shared values">
        <EmptyState
          title="Nothing to fill in"
          description="The company record supplies every value these templates need."
        />
      </Card>
    );
  }
  return (
    <Card
      title="Shared values"
      subtitle="Used for every company in this batch"
      actions={missing.length === 0 ? <Pill tone="green">Ready</Pill> : <Pill tone="amber">Missing data</Pill>}
    >
      <div className="stack">
        {keys.map((key) => (
          <Field key={key} label={fieldLabel(key)}>
            {key === "resolution.items" ? (
              <TextArea
                name={"master-" + key}
                value={values[key] ?? ""}
                maxLength={5000}
                rows={8}
                placeholder={"Subject of the resolutions (optional)\n## FIRST RESOLUTION HEADING\nRESOLVED that ...\n## SECOND RESOLUTION HEADING\nRESOLVED that ..."}
                onChange={(event) => onChange(key, event.target.value)}
              />
            ) : (
              <TextInput
                name={"master-" + key}
                value={values[key] ?? ""}
                maxLength={500}
                placeholder={isDateKey(key) ? "e.g. 1 Dec 2026" : key.endsWith("time") ? "e.g. 14:00" : "Leave blank to show a highlighted placeholder"}
                onChange={(event) => onChange(key, event.target.value)}
              />
            )}
          </Field>
        ))}
      </div>
    </Card>
  );
}

