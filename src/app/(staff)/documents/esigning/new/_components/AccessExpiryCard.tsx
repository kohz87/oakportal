"use client";

import { Card, Field, SelectInput } from "@/components/ui";
import type { AccessChoice, WizardDelivery } from "../_lib/wizard-types";

export interface AccessExpiryCardProps {
  delivery: WizardDelivery;
  onChange: (patch: Partial<WizardDelivery>) => void;
}

// How signers open the envelope, and when the links stop working.
export function AccessExpiryCard({ delivery, onChange }: AccessExpiryCardProps) {
  return (
    <Card title="Security and expiry">
      <div className="grid esg-gap-12">
        <Field label="How signers open it">
          <SelectInput
            value={delivery.access}
            onChange={(event) => onChange({ access: event.currentTarget.value as AccessChoice })}
            options={[
              { value: "link", label: "Signing link only" },
              { value: "code", label: "Signing link with a one-time code" },
            ]}
          />
        </Field>
        <Field label="Link expires after">
          <SelectInput
            value={String(delivery.expiryDays)}
            onChange={(event) => onChange({ expiryDays: Number(event.currentTarget.value) })}
            options={[
              { value: "7", label: "7 days" },
              { value: "14", label: "14 days" },
              { value: "30", label: "30 days" },
              { value: "0", label: "Never" },
            ]}
          />
        </Field>
      </div>
    </Card>
  );
}
