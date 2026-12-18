"use client";

import { useState } from "react";
import { Button, ConfirmDialog } from "@/components/ui";
import { actionFailureText } from "../../../_shared/action-failure-text";
import { deleteWizardDraftAction } from "../actions/delete-wizard-draft-action";
import { isDraftGone } from "../_lib/is-draft-gone";

export interface DiscardBatchDraftButtonProps {
  draftId: string;
  disabled?: boolean;
  onDiscarded: () => void;
}

// Throws away the saved draft a batch is kept in. Asks first; the documents already made are not touched.
export function DiscardBatchDraftButton({ draftId, disabled = false, onDiscarded }: DiscardBatchDraftButtonProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setOpen(false);
    setError(null);
  }

  async function confirm() {
    setPending(true);
    try {
      const result = await deleteWizardDraftAction(draftId);
      // A draft that is already gone is as good as discarded.
      if (!result.ok && !isDraftGone(result)) {
        setError(actionFailureText(result) ?? result.error);
        return;
      }
      setOpen(false);
      onDiscarded();
    } catch {
      setError("The draft could not be discarded. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button variant="danger" aria-label="Discard draft" disabled={disabled} onClick={() => setOpen(true)}>
        <span className="floatbar-long">Discard draft</span>
        <span className="floatbar-short">Discard</span>
      </Button>
      <ConfirmDialog
        open={open}
        title="Discard this draft?"
        confirmLabel="Discard draft"
        danger
        pending={pending}
        error={error}
        onConfirm={confirm}
        onCancel={close}
      >
        <p>The saved draft and the choices in it are removed and cannot be recovered. Documents already made are not affected.</p>
      </ConfirmDialog>
    </>
  );
}
