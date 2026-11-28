"use client";

import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { useActionState, useEffect } from "react";
import { Button, SelectInput, TextInput } from "@/components/ui";
import { addContactDetailAction } from "../actions/add-contact-detail-action";
import type { ActionState } from "../../_shared/action-result";

const DETAIL_TYPES = [
  { value: "EMAIL", label: "Email" },
  { value: "PHONE", label: "Phone" },
  { value: "WEBSITE", label: "Website" },
  { value: "OTHER", label: "Other" },
];

export function AddContactDetailForm({ contactId, onDone }: { contactId: string; onDone: () => void }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(addContactDetailAction, null);

  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);

  const message = formSummaryText(state, []) || null;
  return (
    <form action={formAction} className="co-form">
      <input type="hidden" name="contactId" value={contactId} />
      <SelectInput name="detailType" aria-label="Detail type" options={DETAIL_TYPES} />
      <TextInput name="value" aria-label="Email, phone or web address" placeholder="Email, phone or web address" required maxLength={200} />
      <TextInput name="label" aria-label="Purpose" placeholder="Purpose, e.g. Work (optional)" maxLength={60} />
      {message ? <p className="form-error" role="alert">{message}</p> : null}
      <div className="acts end">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          Add detail
        </Button>
      </div>
    </form>
  );
}
