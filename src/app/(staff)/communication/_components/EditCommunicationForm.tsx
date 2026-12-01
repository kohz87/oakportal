"use client";

import { useEffect } from "react";
import { Button, ClipName, DateTimeInput, Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import { directionLabel } from "@/lib/labels/direction-label";
import { FieldMessages } from "../../_shared/FieldMessages";
import { FormSummary } from "../../_shared/FormSummary";
import type { ActionState } from "../../_shared/action-result";
import { useKeptForm } from "../../_shared/use-kept-form";
import { updateCommunicationAction } from "../actions/update-communication-action";
import { LOGGABLE_CHANNEL_CHOICES } from "../_lib/channel-choices";
import type { CommunicationRow } from "../_lib/to-communication-rows";

const SHOWN_KEYS = ["channel", "direction", "sentAt", "subject", "body"];
const DIRECTION_OPTIONS = ["OUTBOUND", "INBOUND"].map((direction) => ({ value: direction, label: directionLabel(direction) }));

export interface EditCommunicationFormProps {
  row: CommunicationRow;
  onDone: () => void;
}

// Changes a logged call, meeting or note, including when it happened (the date and time start as logged).
export function EditCommunicationForm({ row, onDone }: EditCommunicationFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(updateCommunicationAction, null, "Entry saved");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="co-form">
      <FormSummary state={state} shownKeys={SHOWN_KEYS} />
      <input type="hidden" name="communicationId" value={row.id} />
      <p className="foot-note">
        <ClipName name={row.companyName} /> · logged by {row.loggedBy}
      </p>
      <Field label="Channel">
        <SelectInput name="channel" options={LOGGABLE_CHANNEL_CHOICES} defaultValue={row.channelCode} />
        <FieldMessages name="channel" messages={errors.channel} />
      </Field>
      <Field label="Direction">
        <SelectInput name="direction" options={DIRECTION_OPTIONS} defaultValue={row.directionCode} />
        <FieldMessages name="direction" messages={errors.direction} />
      </Field>
      <Field label="When">
        <DateTimeInput name="sentAt" defaultValue={row.whenInput} keepSavedTime />
        <FieldMessages name="sentAt" messages={errors.sentAt} />
      </Field>
      <Field label="Subject (optional)">
        <TextInput name="subject" maxLength={200} defaultValue={row.subject ?? ""} />
        <FieldMessages name="subject" messages={errors.subject} />
      </Field>
      <Field label="Notes">
        <TextArea name="body" rows={5} maxLength={20000} required defaultValue={row.body} />
        <FieldMessages name="body" messages={errors.body} />
      </Field>
      <div className="acts end">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>Save changes</Button>
      </div>
    </form>
  );
}
