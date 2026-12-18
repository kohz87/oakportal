"use client";

import { useEffect } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { updateContactDetailAction } from "../actions/update-contact-detail-action";
import type { ActionState } from "../../_shared/action-result";
import { FormSummary } from "../../_shared/FormSummary";
import { useKeptForm } from "../../_shared/use-kept-form";
import { FieldErrors } from "./FieldErrors";

const VALUE_LABEL: Record<string, string> = { EMAIL: "Email", PHONE: "Phone", WEBSITE: "Web address", OTHER: "Detail" };
const SHOWN_KEYS = ["value", "label"];

export interface EditContactDetailFormProps {
  contactId: string;
  detail: { id: string; detailType: string; value: string; label: string | null };
  onDone: () => void;
}

// Edits the value and purpose of one contact detail. The type and the Main or company tie stay as they are. A wrong value says so under the value.
export function EditContactDetailForm({ contactId, detail, onDone }: EditContactDetailFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(updateContactDetailAction, null, "Detail saved");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="co-form">
      <FormSummary state={state} shownKeys={SHOWN_KEYS} />
      <input type="hidden" name="contactId" value={contactId} />
      <input type="hidden" name="detailId" value={detail.id} />
      <Field label={VALUE_LABEL[detail.detailType] ?? "Detail"}>
        <TextInput name="value" defaultValue={detail.value} required maxLength={200} />
        <FieldErrors name="value" messages={errors.value} />
      </Field>
      <Field label="Purpose (optional)">
        <TextInput name="label" defaultValue={detail.label ?? ""} placeholder="Purpose, e.g. Work" maxLength={60} />
        <FieldErrors name="label" messages={errors.label} />
      </Field>
      <div className="acts end">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          Save detail
        </Button>
      </div>
    </form>
  );
}
