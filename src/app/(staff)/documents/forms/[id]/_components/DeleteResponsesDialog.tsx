"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Field } from "@/components/ui/Field";
import { TextArea } from "@/components/ui/TextArea";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { deleteResponsesAction } from "../actions/delete-responses-action";

// Deletes the ticked responses after a required reason. Their files are removed and cannot be recovered; the list counts go down.
export function DeleteResponsesDialog({
  formId,
  ids,
  open,
  onClose,
  onDone,
}: {
  formId: string;
  ids: readonly string[];
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState<FormActionState, FormData>(deleteResponsesAction, null);
  const [reason, setReason] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const count = ids.length;
  return (
    <ConfirmDialog
      open={open}
      title={"Delete " + count + (count === 1 ? " response?" : " responses?")}
      confirmLabel={count === 1 ? "Delete response" : "Delete responses"}
      danger
      pending={pending}
      error={state && !state.ok ? state.error : null}
      confirmDisabled={reason.trim().length < 3}
      onConfirm={() => formRef.current?.requestSubmit()}
      onCancel={onClose}
    >
      <p>Their uploaded files are removed and cannot be recovered. The responses leave the list.</p>
      <form ref={formRef} action={formAction}>
        <input type="hidden" name="formId" value={formId} />
        <input type="hidden" name="ids" value={ids.join(",")} />
        <Field label="Why are you deleting them?">
          <TextArea name="reason" rows={2} value={reason} onChange={(event) => setReason(event.target.value)} />
        </Field>
      </form>
    </ConfirmDialog>
  );
}
