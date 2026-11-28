"use client";

import { useActionState, useEffect } from "react";
import { Button, Field, SelectInput, TextArea, TextInput, type SelectOption } from "@/components/ui";
import { logCommunicationAction, type LogCommunicationState } from "../actions/log-communication-action";
import { channelLabel } from "@/lib/labels/channel-label";
import { directionLabel } from "@/lib/labels/direction-label";
import { formSummaryText } from "../../_shared/form-summary-text";
import { failedFieldKeys } from "../../_shared/failed-field-keys";

export interface LogCompanyOption {
  value: string;
  label: string;
}

export interface LogCommunicationFormProps {
  /** Left out when the person cannot read companies; the company select is then hidden. */
  companies?: readonly LogCompanyOption[];
  onDone: () => void;
  onCancel: () => void;
}

const INITIAL: LogCommunicationState = {};

const CHANNEL_OPTIONS: SelectOption[] = ["CALL", "MEETING", "NOTE", "EMAIL_CHANNEL"].map((channel) => ({
  value: channel,
  label: channelLabel(channel),
}));

const DIRECTION_OPTIONS: SelectOption[] = ["OUTBOUND", "INBOUND"].map((direction) => ({
  value: direction,
  label: directionLabel(direction),
}));

export function LogCommunicationForm({ companies, onDone, onCancel }: LogCommunicationFormProps) {
  const [state, formAction, pending] = useActionState(logCommunicationAction, INITIAL);
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  const companyOptions: SelectOption[] | null = companies
    ? companies.length > 0
      ? [...companies]
      : [{ value: "", label: "No companies yet" }]
    : null;
  const messages = Object.values(state.fieldErrors ?? {}).flat();

  return (
    <form action={formAction} className="co-form">
      {companyOptions ? (
        <Field label="Company">
          <SelectInput name="companyId" options={companyOptions} required />
        </Field>
      ) : null}
      <Field label="Channel">
        <SelectInput name="channel" options={CHANNEL_OPTIONS} />
      </Field>
      <Field label="Direction">
        <SelectInput name="direction" options={DIRECTION_OPTIONS} />
      </Field>
      <Field label="When (optional)">
        <TextInput name="sentAt" type="datetime-local" />
      </Field>
      <Field label="Subject (optional)">
        <TextInput name="subject" maxLength={200} />
      </Field>
      <Field label="From email (optional)">
        <TextInput name="fromEmail" type="email" maxLength={254} />
      </Field>
      <Field label="Notes">
        <TextArea name="body" rows={4} maxLength={20000} required />
      </Field>
      {formSummaryText(state, failedFieldKeys(state)) ? <p role="alert" className="notice">{formSummaryText(state, failedFieldKeys(state))}</p> : null}
      {messages.map((message, index) => (
        <p key={index} role="alert" className="notice">{message}</p>
      ))}
      <div className="acts end">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>Save</Button>
      </div>
    </form>
  );
}
