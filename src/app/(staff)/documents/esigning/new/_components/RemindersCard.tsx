"use client";

import { Card, Field, SelectInput } from "@/components/ui";
import type { WizardDelivery } from "../_lib/wizard-types";
import { ToggleRow } from "./ToggleRow";

export interface RemindersCardProps {
  delivery: WizardDelivery;
  onChange: (patch: Partial<WizardDelivery>) => void;
}

// Optional reminders, off by default. They go by email to signers who have not signed yet.
export function RemindersCard({ delivery, onChange }: RemindersCardProps) {
  return (
    <Card title="Automatic reminders" subtitle="Optional">
      <ToggleRow
        checked={delivery.remindersOn}
        label="Send reminders automatically"
        detail={
          delivery.method === "link"
            ? "Links you share yourself get no reminder emails."
            : "By email to signers who have not signed yet. Stops when they sign or decline"
        }
        onChange={(remindersOn) => onChange({ remindersOn })}
      />
      {delivery.remindersOn ? (
        <>
          <div className="grid esg-gap-12">
            <Field label="Remind every">
              <SelectInput
                value={String(delivery.everyDays)}
                onChange={(event) => onChange({ everyDays: Number(event.currentTarget.value) })}
                options={[
                  { value: "1", label: "1 day" },
                  { value: "2", label: "2 days" },
                  { value: "3", label: "3 days" },
                  { value: "7", label: "7 days" },
                ]}
              />
            </Field>
            <Field label="Stop after">
              <SelectInput
                value={String(delivery.maxReminders)}
                onChange={(event) => onChange({ maxReminders: Number(event.currentTarget.value) })}
                options={[
                  { value: "3", label: "3 reminders" },
                  { value: "5", label: "5 reminders" },
                  { value: "10", label: "10 reminders" },
                ]}
              />
            </Field>
          </div>
          <ToggleRow
            checked={delivery.remindBeforeExpiry}
            label="Also remind 2 days before the link expires"
            detail={
              delivery.method === "link"
                ? "Links you share yourself get no reminder emails, so this sends nothing."
                : delivery.expiryDays === 0
                  ? "No expiry is set, so this sends nothing."
                  : "Only with automatic reminders on and an expiry set. One per signer, even after the limit is reached."
            }
            onChange={(remindBeforeExpiry) => onChange({ remindBeforeExpiry })}
          />
          <p className="foot-note">A signer is emailed at most once an hour. Reminders you send yourself do not count towards the limit, and put off the next automatic one.</p>
        </>
      ) : (
        <p className="foot-note">
          {delivery.method === "link"
            ? "Off. Links you share get no reminder emails."
            : "Off: none are sent automatically. You can send one from the envelope, at most once an hour to each signer."}
        </p>
      )}
    </Card>
  );
}
