"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { FormStatus } from "@/generated/prisma/enums";
import { setFormStatusAction } from "../actions/set-form-status-action";
import type { FormActionState } from "../../_lib/form-action-state";

export interface FormStatusButtonProps {
  formId: string;
  status: FormStatus;
}

// The status actions for a form: publish a draft, publish changes or unpublish a live form, or restore an archived one as a draft.
export function FormStatusButton({ formId, status }: FormStatusButtonProps) {
  const [state, formAction, pending] = useActionState<FormActionState, FormData>(setFormStatusAction, null);
  const actions: { label: string; next: "PUBLISHED" | "DRAFT"; primary: boolean }[] =
    status === "PUBLISHED"
      ? [
          { label: "Publish changes", next: "PUBLISHED", primary: true },
          { label: "Unpublish", next: "DRAFT", primary: false },
        ]
      : status === "ARCHIVED"
        ? [{ label: "Restore as draft", next: "DRAFT", primary: false }]
        : [{ label: "Publish", next: "PUBLISHED", primary: true }];
  return (
    <>
      {actions.map((action) => (
        <form key={action.next + action.label} action={formAction} className="acts">
          <input type="hidden" name="formId" value={formId} />
          <input type="hidden" name="status" value={action.next} />
          <Button type="submit" variant={action.primary ? "primary" : "default"} disabled={pending}>
            {action.label}
          </Button>
        </form>
      ))}
      {state && !state.ok ? <p role="alert" className="notice">{state.error}</p> : null}
    </>
  );
}
