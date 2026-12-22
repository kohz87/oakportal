"use client";

import { useContext, useState, useTransition } from "react";
import { ConfirmDialog, Field, TextArea } from "@/components/ui";
import { ToastContext } from "@/components/ui/ToastContext";
import { BackScopeContext } from "@/components/ui/back-scope-context";
import { forgetWhileDeleting } from "@/lib/surface/back-trail/forget-while-deleting";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { runConfirmedAction } from "@/app/(staff)/_shared/run-confirmed-action";
import { deleteDraftResult } from "../_lib/delete-draft-result";

export interface DeleteDraftDialogProps {
  formId: string;
  draftId: string;
  open: boolean;
  onClose: () => void;
}

// The dialog that deletes a saved draft from the drafts table: asks for a reason, then the row disappears. The caller owns when it is open.
export function DeleteDraftDialog({ formId, draftId, open, onClose }: DeleteDraftDialogProps) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useContext(ToastContext)?.toast;
  const scope = useContext(BackScopeContext);

  function confirm() {
    const formData = new FormData();
    formData.set("formId", formId);
    formData.set("draftId", draftId);
    formData.set("reason", reason.trim());
    setError(null);
    startTransition(async () => {
      const remove = (state: ActionState, data: FormData) =>
        forgetWhileDeleting(scope, "/documents/forms/" + formId + "/drafts/" + draftId, () => deleteDraftResult(state, data));
      const failure = await runConfirmedAction(remove, formData, "Draft deleted", toast);
      if (failure !== null) {
        setError(failure);
        return;
      }
      setReason("");
      onClose();
    });
  }

  return (
    <ConfirmDialog
      open={open}
      title="Delete this draft?"
      confirmLabel="Delete draft"
      danger
      pending={pending}
      error={error}
      confirmDisabled={reason.trim() === ""}
      onConfirm={confirm}
      onCancel={() => {
        setError(null);
        onClose();
      }}
    >
      <p>The resume link stops working, and what the person has filled in so far and any files they added are removed. This cannot be undone.</p>
      <Field label="Why are you deleting it?">
        <TextArea rows={3} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} required />
      </Field>
    </ConfirmDialog>
  );
}
