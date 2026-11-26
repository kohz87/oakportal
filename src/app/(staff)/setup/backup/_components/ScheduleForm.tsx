"use client";

import { useActionState, type CSSProperties } from "react";
import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import { saveBackupScheduleAction } from "../actions/save-backup-schedule-action";
import type { BackupActionState } from "../_lib/backup-action-state";
import type { ScheduleFormValues } from "../_lib/schedule-form-values";

const INITIAL: BackupActionState = {};
const FREQUENCY_OPTIONS = [
  { value: "DAILY", label: "Every day" },
  { value: "WEEKLY", label: "Every week (Sundays)" },
];

// The schedule form: on or off, how often, the time in Singapore, and how many backups to keep.
export function ScheduleForm({ initial }: { initial: ScheduleFormValues }) {
  const [state, formAction, pending] = useActionState(saveBackupScheduleAction, INITIAL);
  const messages = Object.values(state.fieldErrors ?? {}).flat();
  return (
    <form action={formAction} className="stack">
      <label className="row">
        <input type="checkbox" name="enabled" defaultChecked={initial.enabled} />
        <span>Back up on a schedule</span>
      </label>
      <div className="grid" style={{ "--min": "120px" } as CSSProperties}>
        <Field label="How often">
          <SelectInput name="frequency" defaultValue={initial.frequency} options={FREQUENCY_OPTIONS} />
        </Field>
        <Field label="At (Singapore time)">
          <TextInput name="time" type="time" defaultValue={initial.time} required />
        </Field>
        <Field label="Keep the newest">
          <TextInput name="keep" type="number" min={1} max={60} defaultValue={initial.keep} required />
        </Field>
      </div>
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending}>
          Save schedule
        </Button>
        {state.message ? <span className="s" role="status">{state.message}</span> : null}
      </div>
      {state.error ? <p role="alert" className="notice">{state.error}</p> : null}
      {messages.map((message, index) => (
        <p key={index} role="alert" className="notice">{message}</p>
      ))}
    </form>
  );
}
