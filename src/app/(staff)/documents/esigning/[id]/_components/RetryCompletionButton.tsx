"use client";

import { useState, useTransition } from "react";
import { Button, ConfirmDialog } from "@/components/ui";
import { retryCompletionAction } from "../actions/retry-completion-action";

// "Try again" for a completion run that failed: asks first, then makes the signed files once more.
export function RetryCompletionButton({ envelopeId }: { envelopeId: string }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = () =>
    start(async () => {
      setMessage(null);
      const result = await retryCompletionAction(envelopeId);
      setOpen(false);
      if (!result.ok) setMessage(result.error);
    });
  return (
    <div className="acts">
      <Button size="sm" disabled={pending} onClick={() => setOpen(true)}>
        Try again
      </Button>
      {message ? <span className="form-error">{message}</span> : null}
      <ConfirmDialog
        open={open}
        title="Make the files again"
        confirmLabel="Try again"
        pending={pending}
        onCancel={() => setOpen(false)}
        onConfirm={run}
      >
        <p>This makes the signed PDFs and certificate. If it works, completion emails go out as set for this envelope.</p>
      </ConfirmDialog>
    </div>
  );
}
