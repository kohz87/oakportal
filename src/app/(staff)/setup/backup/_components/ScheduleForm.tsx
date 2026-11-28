"use client";

import { useActionState, useRef } from "react";
import { Field, SelectInput, TextInput } from "@/components/ui";
import { saveBackupScheduleAction } from "../actions/save-backup-schedule-action";
import type { BackupActionState } from "../_lib/backup-action-state";
import type { ScheduleFormValues } from "../_lib/schedule-form-values";
import { formSummaryText } from "../../../_shared/form-summary-text";
import { failedFieldKeys } from "../../../_shared/failed-field-keys";

const INITIAL: BackupActionState = {};
const FREQUENCY_OPTIONS = [
  { value: "OFF", label: "Off" },
  { value: "DAILY", label: "Every day" },
  { value: "WEEKLY", label: "Every week (Sundays)" },
];

// The schedule fields as in the mockup: how often, the time (24 hours, Singapore) and how many to keep, with a switch
// (Off switches the schedule off). There is no Save button: a change is saved at once.
export function ScheduleForm({ initial }: { initial: ScheduleFormValues }) {
  const [state, formAction] = useActionState(saveBackupScheduleAction, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);
  const save = () => formRef.current?.requestSubmit();
  const messages = Object.values(state.fieldErrors ?? {}).flat();
  return (
    <form action={formAction} ref={formRef} className="stack">
      <div className="grid min-120 sched-grid">
        <Field label="How often">
          <SelectInput name="frequency" defaultValue={initial.enabled ? initial.frequency : "OFF"} options={FREQUENCY_OPTIONS} onChange={save} />
        </Field>
        <Field label="At">
          <TextInput name="time" defaultValue={initial.time} placeholder="00:00" pattern="[0-2][0-9]:[0-5][0-9]" required onBlur={save} />
        </Field>
        <Field label="Keep the newest">
          <TextInput name="keep" type="number" min={1} max={60} defaultValue={initial.keep} required onBlur={save} />
        </Field>
      </div>
      {state.message ? <span className="foot-note" role="status">{state.message}</span> : null}
      {formSummaryText(state, failedFieldKeys(state)) ? <p role="alert" className="form-error">{formSummaryText(state, failedFieldKeys(state))}</p> : null}
      {messages.map((message, index) => (
        <p key={index} role="alert" className="form-error">{message}</p>
      ))}
    </form>
  );
}
