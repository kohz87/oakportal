"use client";

import { useEffect, useState } from "react";
import { Button, DateInput, Field, SelectInput, TextInput, type SelectOption } from "@/components/ui";
import type { ActionState } from "../../_shared/action-result";
import { FieldMessages } from "../../_shared/FieldMessages";
import { FormSummary } from "../../_shared/FormSummary";
import { useKeptForm } from "../../_shared/use-kept-form";
import { changeServiceStatusAction } from "../actions/change-service-status-action";

export interface EditServiceFormProps {
  clientServiceId: string;
  serviceName: string;
  status: string;
  startDay: string;
  /** The client's owner now (empty for none), and the choices; without choices the Owner field is left out. */
  ownerUserId?: string | null;
  ownerOptions?: readonly SelectOption[];
  onDone: () => void;
  onCancel: () => void;
}

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Active" },
  { value: "PAUSED", label: "Paused" },
  { value: "ENDED", label: "Ended" },
];

const SHOWN_KEYS = ["status", "endDate", "owner"];

// Edit service: the service and start date for reference, the status to change (Ended asks for the end date, and is refused without one),
// and the owner of the client. A failed save keeps what was typed and shows the message beside its field.
export function EditServiceForm({ clientServiceId, serviceName, status, startDay, ownerUserId = null, ownerOptions, onDone, onCancel }: EditServiceFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(changeServiceStatusAction, null, "Service updated");
  const errors = state && !state.ok ? state.fieldErrors : {};
  const [picked, setPicked] = useState(status);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form {...formProps} className="svc-form">
      <input type="hidden" name="clientServiceId" value={clientServiceId} />
      <input type="hidden" name="current" value={status} />
      <input type="hidden" name="currentOwner" value={ownerUserId ?? ""} />
      <FormSummary state={state} shownKeys={SHOWN_KEYS} />
      <Field label="Service">
        <TextInput value={serviceName} readOnly />
      </Field>
      <Field label="Status">
        <SelectInput name="status" options={STATUS_OPTIONS} value={picked} onChange={(event) => setPicked(event.target.value)} />
        <FieldMessages name="status" messages={errors.status} />
      </Field>
      <Field label="Start">
        <DateInput value={startDay} readOnly />
      </Field>
      {picked === "ENDED" && status !== "ENDED" ? (
        <Field label="End date">
          <DateInput name="endDate" />
          <FieldMessages name="endDate" messages={errors.endDate} />
        </Field>
      ) : null}
      {ownerOptions ? (
        <Field label="Owner">
          <SelectInput name="owner" options={ownerOptions} defaultValue={ownerUserId ?? ""} />
          <FieldMessages name={["owner", "ownerUserId"]} messages={errors.owner ?? errors.ownerUserId} />
          <span className="foot-note">The owner looks after the client, so it applies to every service of that client.</span>
        </Field>
      ) : null}
      <span className="foot-note">Pausing stops new deadlines and billing; ending keeps the history.</span>
      <div className="acts">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
