"use client";

import { Card, Field, SelectInput } from "@/components/ui";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import type { AccessChoice, WizardDelivery } from "../_lib/wizard-types";

export interface AccessExpiryCardProps {
  delivery: WizardDelivery;
  /** Email is not set up here, so no code can reach a signer. */
  mailOff?: boolean;
  onChange: (patch: Partial<WizardDelivery>) => void;
}

// How signers open the envelope, and when the links stop working.
export function AccessExpiryCard({ delivery, mailOff = false, onChange }: AccessExpiryCardProps) {
  const fixed = delivery.fixedExpiresAt ? new Date(delivery.fixedExpiresAt) : null;
  const days = [7, 14, 30];
  // A saved number of days outside the usual choices is still shown as it is.
  if (delivery.expiryDays > 0 && !days.includes(delivery.expiryDays)) days.push(delivery.expiryDays);
  const lapsed = delivery.expiryDays === -1 && fixed !== null && fixed.getTime() <= Date.now();
  return (
    <Card id="wizard-expiry" title="Security and expiry">
      <div className="grid esg-gap-12">
        <Field label="How signers open it">
          <SelectInput
            value={delivery.access}
            aria-describedby={mailOff ? "wizard-code-off" : undefined}
            onChange={(event) => onChange({ access: event.currentTarget.value as AccessChoice })}
            options={[
              { value: "link", label: "Signing link only" },
              { value: "code", label: "Signing link with a one-time code", disabled: mailOff },
            ]}
          />
        </Field>
        {mailOff ? (
          <p id="wizard-code-off" className={delivery.access === "code" ? "foot-note esg-amber" : "foot-note"}>
            {"A one-time code goes by email, and email is not set up here." + (delivery.access === "code" ? " Choose “Signing link only”." : "")}
          </p>
        ) : null}
        <Field label="Link expires after">
          <SelectInput
            value={String(delivery.expiryDays)}
            onChange={(event) => onChange({ expiryDays: Number(event.currentTarget.value) })}
            options={[
              ...(fixed ? [{ value: "-1", label: "Fixed date: " + formatDateTimeSgt(fixed) }] : []),
              ...days.map((count) => ({ value: String(count), label: count + " days" })),
              { value: "0", label: "Never" },
            ]}
          />
        </Field>
        {lapsed ? (
          <p className="foot-note" role="alert" suppressHydrationWarning>
            This date has passed. Choose a new expiry before sending.
          </p>
        ) : null}
      </div>
    </Card>
  );
}
