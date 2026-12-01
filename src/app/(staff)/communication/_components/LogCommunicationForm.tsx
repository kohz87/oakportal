"use client";

import { useEffect } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, Field, SelectInput, TextArea, TextInput, DateTimeInput, type SelectOption } from "@/components/ui";
import { logCommunicationAction, type LogCommunicationState } from "../actions/log-communication-action";
import { directionLabel } from "@/lib/labels/direction-label";
import { FieldMessages } from "../../_shared/FieldMessages";
import { FormSummary } from "../../_shared/FormSummary";
import { useKeptForm } from "../../_shared/use-kept-form";
import { LOGGABLE_CHANNEL_CHOICES } from "../_lib/channel-choices";

export interface LogCompanyOption {
  value: string;
  label: string;
}

export interface LogCommunicationFormProps {
  /** Left out when the person cannot read companies; the company select is then hidden. */
  companies?: readonly LogCompanyOption[];
  /** A fixed company (a company's own page): sent as a hidden field, with no company box. */
  companyId?: string;
  onDone: () => void;
  onCancel: () => void;
}

const INITIAL: LogCommunicationState = {};

const SHOWN_KEYS = ["companyId", "channel", "direction", "sentAt", "subject", "body"];

const DIRECTION_OPTIONS: SelectOption[] = ["OUTBOUND", "INBOUND"].map((direction) => ({
  value: direction,
  label: directionLabel(direction),
}));

export function LogCommunicationForm({ companies, companyId, onDone, onCancel }: LogCommunicationFormProps) {
  const { state, blocked, formProps } = useKeptForm<LogCommunicationState>(logCommunicationAction, INITIAL, "Communication logged");
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  const errors = state.fieldErrors ?? {};

  return (
    <form {...formProps} className="co-form">
      <FormSummary state={state} shownKeys={SHOWN_KEYS} />
      {companyId ? <input type="hidden" name="companyId" value={companyId} /> : null}
      {companies ? (
        <Field label="Company">
          <CompanyPicker name="companyId" options={companies} required />
          <FieldMessages name="companyId" messages={errors.companyId} />
        </Field>
      ) : null}
      <Field label="Channel">
        <SelectInput name="channel" options={LOGGABLE_CHANNEL_CHOICES} />
        <FieldMessages name="channel" messages={errors.channel} />
      </Field>
      <Field label="Direction">
        <SelectInput name="direction" options={DIRECTION_OPTIONS} />
        <FieldMessages name="direction" messages={errors.direction} />
      </Field>
      <Field label="When (optional)">
        <DateTimeInput name="sentAt" />
        <FieldMessages name="sentAt" messages={errors.sentAt} />
      </Field>
      <Field label="Subject (optional)">
        <TextInput name="subject" maxLength={200} />
        <FieldMessages name="subject" messages={errors.subject} />
      </Field>
      <Field label="Notes">
        <TextArea name="body" rows={4} maxLength={20000} required />
        <FieldMessages name="body" messages={errors.body} />
      </Field>
      <div className="acts end">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>Save</Button>
      </div>
    </form>
  );
}
