"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Field, SelectInput, TextInput } from "@/components/ui";
import { saveBackupScheduleAction } from "../actions/save-backup-schedule-action";
import type { BackupActionState } from "../_lib/backup-action-state";
import type { ScheduleFormValues } from "../_lib/schedule-form-values";
import { formSummaryText } from "../../../_shared/form-summary-text";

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
  // What the person typed is kept in state: a refused save resets the form, and the box must keep their text beside its message.
  const [frequency, setFrequency] = useState(initial.enabled ? initial.frequency : "OFF");
  const [time, setTime] = useState(initial.time);
  const [keep, setKeep] = useState(String(initial.keep));
  // Sent without the form submit, so React does not reset the form after each save (the "How often" list would snap back).
  const save = () => {
    const form = formRef.current;
    if (form) startTransition(() => formAction(new FormData(form)));
  };
  return (
    <form action={formAction} ref={formRef} className="stack" noValidate>
      <div className="grid min-120 sched-grid">
        <Field label="How often">
          <SelectInput name="frequency" value={frequency} options={FREQUENCY_OPTIONS} onChange={(event) => { setFrequency(event.target.value); save(); }} />
          <FieldMessages name="frequency" messages={state.fieldErrors?.frequency} />
        </Field>
        <Field label="At">
          <TextInput name="time" value={time} onChange={(event) => setTime(event.target.value)} placeholder="00:00" pattern="[0-2][0-9]:[0-5][0-9]" required onBlur={save} aria-invalid={state.fieldErrors?.time ? true : undefined} />
          <FieldMessages name="time" messages={state.fieldErrors?.time} />
        </Field>
        <Field label="Keep the newest">
          <TextInput name="keep" type="number" min={1} max={60} value={keep} onChange={(event) => setKeep(event.target.value)} required onBlur={save} aria-invalid={state.fieldErrors?.keep ? true : undefined} />
          <FieldMessages name="keep" messages={state.fieldErrors?.keep} />
        </Field>
      </div>
      {state.message ? <span className="foot-note" role="status">{state.message}</span> : null}
      {formSummaryText(state, ["frequency", "time", "keep"]) ? <p role="alert" className="form-error">{formSummaryText(state, ["frequency", "time", "keep"])}</p> : null}
    </form>
  );
}
