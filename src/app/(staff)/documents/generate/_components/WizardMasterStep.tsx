"use client";

import { Card, EmptyState, Pill } from "@/components/ui";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { FieldInput } from "./FieldInput";

export interface WizardMasterStepProps {
  specs: FieldSpec[];
  values: Record<string, string>;
  /** A message for each value that is typed but wrong (by key); shown under its control. */
  problems?: Readonly<Record<string, string>>;
  /** A quiet line under a control that not every company needs, by key. */
  hints?: Readonly<Record<string, string>>;
  /** The names of the values that are not asked, because their sections are off. */
  notAsked?: readonly string[];
  onChange: (key: string, value: string) => void;
}

// Step 3: values the batch needs once, for every company. Company details are filled in from the client record.
export function WizardMasterStep({ specs, values, problems = {}, hints = {}, notAsked = [], onChange }: WizardMasterStepProps) {
  // The badge counts typed values that are wrong. A blank value is allowed (the draft shows a highlighted placeholder), so it is not counted.
  const problemCount = specs.filter((spec) => problems[spec.key]).length;
  const off = notAsked.length > 0 ? <p className="foot-note">{"Not asked, because its section is off: " + notAsked.join(", ") + "."}</p> : null;
  if (specs.length === 0) {
    return (
      <Card title="Shared values">
        <EmptyState
          title="Nothing to fill in"
          description={off ? "No section that is on needs a shared value." : "The company record supplies every value these templates need."}
        />
        {off}
      </Card>
    );
  }
  return (
    <Card
      title="Shared values"
      subtitle="Used for every company in this batch"
      actions={problemCount === 0 ? <Pill tone="green">Ready</Pill> : <Pill tone="amber">{"Fix " + problemCount + (problemCount === 1 ? " field" : " fields")}</Pill>}
    >
      <div className="stack frm-space">
        {specs.map((spec) => (
          <FieldInput
            key={spec.key}
            spec={spec}
            name={"master-" + spec.key}
            value={values[spec.key] ?? ""}
            problem={problems[spec.key]}
            hint={hints[spec.key]}
            placeholder="Leave blank to show a highlighted placeholder"
            onChange={(value) => onChange(spec.key, value)}
          />
        ))}
      </div>
      {off}
    </Card>
  );
}
