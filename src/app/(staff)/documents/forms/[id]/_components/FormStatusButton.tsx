"use client";

import { startTransition, useActionState } from "react";
import { Button, MoreMenu } from "@/components/ui";
import type { FormStatus } from "@/generated/prisma/enums";
import { setFormStatusAction } from "../actions/set-form-status-action";
import type { FormActionState } from "../../_lib/form-action-state";

export interface FormStatusButtonProps {
  formId: string;
  status: FormStatus;
}

// The status actions for a form: publish a draft, publish changes (Unpublish sits in the "..." menu) or restore an archived one as a draft.
export function FormStatusButton({ formId, status }: FormStatusButtonProps) {
  const [state, formAction, pending] = useActionState<FormActionState, FormData>(setFormStatusAction, null);
  function submit(next: "PUBLISHED" | "DRAFT") {
    const formData = new FormData();
    formData.set("formId", formId);
    formData.set("status", next);
    startTransition(() => formAction(formData));
  }
  const main =
    status === "PUBLISHED"
      ? { label: "Publish changes", next: "PUBLISHED" as const, primary: true }
      : status === "ARCHIVED"
        ? { label: "Restore as draft", next: "DRAFT" as const, primary: false }
        : { label: "Publish", next: "PUBLISHED" as const, primary: true };
  return (
    <>
      <Button variant={main.primary ? "primary" : "default"} disabled={pending} onClick={() => submit(main.next)}>
        {main.label}
      </Button>
      {status === "PUBLISHED" ? (
        <MoreMenu label="More form actions">
          {(close) => (
            <button type="button" disabled={pending} onClick={() => { close(); submit("DRAFT"); }}>
              Unpublish
            </button>
          )}
        </MoreMenu>
      ) : null}
      {state && !state.ok ? <p role="alert" className="notice">{state.error}</p> : null}
    </>
  );
}
