"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect, useState } from "react";
import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import type { ActionState } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";
import { changeServiceStatusAction } from "../actions/change-service-status-action";

export interface EditServiceFormProps {
  clientServiceId: string;
  serviceName: string;
  status: string;
  startDay: string;
  onDone: () => void;
  onCancel: () => void;
}

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Active" },
  { value: "PAUSED", label: "Paused" },
  { value: "ENDED", label: "Ended" },
];

// Edit service (mockup): the service and start date for reference, the status to change, and the hint. Ending asks for the end date.
export function EditServiceForm({ clientServiceId, serviceName, status, startDay, onDone, onCancel }: EditServiceFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(changeServiceStatusAction, null);
  useSavedToast(state, "Service updated");
  const [picked, setPicked] = useState(status);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={formAction} className="svc-form">
      <input type="hidden" name="clientServiceId" value={clientServiceId} />
      <input type="hidden" name="current" value={status} />
      <Field label="Service">
        <TextInput value={serviceName} readOnly />
      </Field>
      <Field label="Status">
        <SelectInput name="status" options={STATUS_OPTIONS} value={picked} onChange={(event) => setPicked(event.target.value)} />
      </Field>
      <Field label="Start">
        <TextInput type="date" value={startDay} readOnly />
      </Field>
      {picked === "ENDED" && status !== "ENDED" ? (
        <Field label="End date">
          <TextInput name="endDate" type="date" required />
        </Field>
      ) : null}
      <span className="foot-note">Pausing stops new deadlines and billing; ending keeps the history.</span>
      <FormError state={state} />
      <div className="acts">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
