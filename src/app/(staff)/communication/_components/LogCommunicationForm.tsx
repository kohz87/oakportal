"use client";

import { useEffect } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, Field, SelectInput, TextArea, TextInput, WarnedDateInput, type SelectOption } from "@/components/ui";
import { logCommunicationAction, type LogCommunicationState } from "../actions/log-communication-action";
import { channelLabel } from "@/lib/labels/channel-label";
import { directionLabel } from "@/lib/labels/direction-label";
import { FieldMessages } from "../../_shared/FieldMessages";
import { FormSummary } from "../../_shared/FormSummary";
import { useKeptForm } from "../../_shared/use-kept-form";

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

const SHOWN_KEYS = ["companyId", "channel", "direction", "sentAt", "subject", "fromEmail", "body"];

const CHANNEL_OPTIONS: SelectOption[] = ["CALL", "MEETING", "NOTE", "EMAIL_CHANNEL"].map((channel) => ({
  value: channel,
  label: channelLabel(channel),
}));

const DIRECTION_OPTIONS: SelectOption[] = ["OUTBOUND", "INBOUND"].map((direction) => ({
  value: direction,
  label: directionLabel(direction),
}));

export function LogCommunicationForm({ companies, onDone, onCancel }: LogCommunicationFormProps) {
  const { state, blocked, formProps } = useKeptForm<LogCommunicationState>(logCommunicationAction, INITIAL, "Communication logged");
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  const errors = state.fieldErrors ?? {};

  return (
    <form {...formProps} className="co-form">
      <FormSummary state={state} shownKeys={SHOWN_KEYS} />
      {companies ? (
        <Field label="Company">
          <CompanyPicker name="companyId" options={companies} required />
          <FieldMessages messages={errors.companyId} />
        </Field>
      ) : null}
      <Field label="Channel">
        <SelectInput name="channel" options={CHANNEL_OPTIONS} />
        <FieldMessages messages={errors.channel} />
      </Field>
      <Field label="Direction">
        <SelectInput name="direction" options={DIRECTION_OPTIONS} />
        <FieldMessages messages={errors.direction} />
      </Field>
      <Field label="When (optional)">
        <WarnedDateInput name="sentAt" type="datetime-local" />
        <FieldMessages messages={errors.sentAt} />
      </Field>
      <Field label="Subject (optional)">
        <TextInput name="subject" maxLength={200} />
        <FieldMessages messages={errors.subject} />
      </Field>
      <Field label="From email (optional)">
        <TextInput name="fromEmail" type="email" maxLength={254} />
        <FieldMessages messages={errors.fromEmail} />
      </Field>
      <Field label="Notes">
        <TextArea name="body" rows={4} maxLength={20000} required />
        <FieldMessages messages={errors.body} />
      </Field>
      <div className="acts end">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>Save</Button>
      </div>
    </form>
  );
}
