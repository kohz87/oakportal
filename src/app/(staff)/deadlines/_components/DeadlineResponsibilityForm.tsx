"use client";

import { useActionState } from "react";
import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import { setDeadlineResponsibilityAction } from "../actions/set-deadline-responsibility-action";
import type { ActionState } from "../../_shared/action-result";
import { RESPONSIBILITY_OPTIONS } from "../_lib/responsibility-label";
import { FormError } from "../../_shared/FormError";

export interface DeadlineResponsibilityFormProps {
  deadlineId: string;
  filingResponsibility: string | null;
  filingProviderName: string | null;
}

export function DeadlineResponsibilityForm({ deadlineId, filingResponsibility, filingProviderName }: DeadlineResponsibilityFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(setDeadlineResponsibilityAction, null);
  return (
    <form action={formAction} className="work-form">
      <input type="hidden" name="deadlineId" value={deadlineId} />
      <Field label="Filed by">
        <SelectInput
          name="filingResponsibility"
          options={RESPONSIBILITY_OPTIONS.map((option) => ({ value: option.value, label: option.label }))}
          defaultValue={filingResponsibility ?? "UNCONFIRMED"}
        />
      </Field>
      <Field label="Provider name, when an external provider files">
        <TextInput name="filingProviderName" maxLength={200} defaultValue={filingProviderName ?? ""} />
      </Field>
      <FormError state={state} />
      <div className="acts">
        <Button type="submit" disabled={pending}>Save responsibility</Button>
      </div>
    </form>
  );
}
