"use client";

import { Card, EmptyState, Field, Pill, TextArea, TextInput } from "@/components/ui";
import { fieldLabel } from "../_lib/field-label";
import { isDateKey } from "../_lib/is-date-key";
import { isTimeKey } from "@/lib/time/is-time-key";

export interface WizardMasterStepProps {
  keys: string[];
  values: Record<string, string>;
  /** A message for each value that is typed but wrong (by key); shown under its box. */
  problems?: Readonly<Record<string, string>>;
  onChange: (key: string, value: string) => void;
}

// Step 3: values the batch needs once, for every company. Company details are filled in from the client record.
export function WizardMasterStep({ keys, values, problems = {}, onChange }: WizardMasterStepProps) {
  // The badge counts typed values that are wrong. A blank value is allowed (the draft shows a highlighted placeholder), so it is not counted.
  const problemCount = keys.filter((key) => problems[key]).length;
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
      actions={problemCount === 0 ? <Pill tone="green">Ready</Pill> : <Pill tone="amber">{"Fix " + problemCount + (problemCount === 1 ? " field" : " fields")}</Pill>}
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
                placeholder={isDateKey(key) ? "e.g. 1 Dec 2026" : isTimeKey(key) ? "e.g. 2:30 pm" : "Leave blank to show a highlighted placeholder"}
                aria-invalid={problems[key] ? true : undefined}
                onChange={(event) => onChange(key, event.target.value)}
              />
            )}
            {problems[key] ? (
              <span className="foot-note" role="alert">
                {problems[key]}
              </span>
            ) : null}
          </Field>
        ))}
      </div>
    </Card>
  );
}

