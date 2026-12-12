"use client";

import { Card, Field, SelectInput } from "@/components/ui";
import { REMIND_BEFORE_DAYS, REMIND_EVERY_DAYS } from "@/server/esigning/reminder-day-choices";
import { scheduleDayOptions } from "../../[id]/_lib/schedule-day-options";
import type { WizardDelivery } from "../_lib/wizard-types";
import { ToggleRow } from "./ToggleRow";

export interface RemindersCardProps {
  delivery: WizardDelivery;
  onChange: (patch: Partial<WizardDelivery>) => void;
}

// The days offered when the reminder before expiry is switched on.
const FIRST_BEFORE_DAYS = 2;

// Two optional reminders, both off by default and independent of each other: regular ones, and one before the link
// expires. Both go by email to signers who have not signed yet.
export function RemindersCard({ delivery, onChange }: RemindersCardProps) {
  const neverExpires = delivery.expiryDays === 0;
  // A manual link gets no reminder emails, so its switches are greyed; what was chosen is kept for a change back to email.
  const manual = delivery.method === "link";
  const before = neverExpires ? null : delivery.remindBeforeDays;
  return (
    <Card title="Reminders" subtitle="Optional. By email to signers who have not signed yet">
      {manual ? <p className="foot-note esg-amber">Manual link: no reminder emails are sent.</p> : null}
      <ToggleRow
        checked={delivery.remindersOn && !manual}
        disabled={manual}
        label="Send reminders automatically"
        detail="Stops when they sign or decline"
        onChange={(remindersOn) => onChange({ remindersOn })}
      />
      {delivery.remindersOn && !manual ? (
        <div className="grid esg-gap-12">
          <Field label="Remind every">
            <SelectInput
              value={String(delivery.everyDays)}
              onChange={(event) => onChange({ everyDays: Number(event.currentTarget.value) })}
              // Without the "Off" choice: the switch above turns it off.
              options={scheduleDayOptions(REMIND_EVERY_DAYS, delivery.everyDays).slice(1)}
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
      ) : null}
      <ToggleRow
        checked={before !== null && !manual}
        disabled={neverExpires || manual}
        label="Remind before the link expires"
        detail={neverExpires ? "These links never expire, so there is nothing to remind before." : "One email to each signer, even after the limit is reached"}
        onChange={(on) => onChange({ remindBeforeDays: on ? FIRST_BEFORE_DAYS : null })}
      />
      {before !== null && !manual ? (
        <Field label="How long before">
          <SelectInput
            value={String(before)}
            onChange={(event) => onChange({ remindBeforeDays: Number(event.currentTarget.value) })}
            options={scheduleDayOptions(REMIND_BEFORE_DAYS, before).slice(1)}
          />
        </Field>
      ) : null}
      {manual ? null : (
        <p className="foot-note">
          A signer is emailed at most once an hour. You can also send one from the envelope; it does not count towards the limit, and puts off the next automatic one.
        </p>
      )}
    </Card>
  );
}
