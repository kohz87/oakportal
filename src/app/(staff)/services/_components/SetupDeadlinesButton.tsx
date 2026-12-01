"use client";

import { useState, useTransition } from "react";
import { Button, ConfirmDialog, useToast } from "@/components/ui";
import type { ServiceDeadlineSetupPreview } from "@/server/client-services/preview-service-deadline-setup";
import { previewServiceDeadlinesAction } from "../actions/preview-service-deadlines-action";
import { setupServiceDeadlinesAction } from "../actions/setup-service-deadlines-action";
import { setupOutcomeText } from "../_lib/setup-outcome-text";
import { setupPreviewLines } from "../_lib/setup-preview-lines";

// "Set up deadlines for this service": opens a dialog that first shows what would be added and linked (a dry run, nothing is saved),
// and only on confirm sets the deadlines up. A toast says what was done.
export function SetupDeadlinesButton({ serviceId }: { serviceId: string }) {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<ServiceDeadlineSetupPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  function show() {
    setOpen(true);
    setPreview(null);
    setError(null);
    startTransition(async () => {
      const result = await previewServiceDeadlinesAction(serviceId);
      if (result.ok) setPreview(result.preview);
      else setError(result.error);
    });
  }

  function confirm() {
    if (!preview) return;
    setError(null);
    startTransition(async () => {
      const result = await setupServiceDeadlinesAction(serviceId, preview);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOpen(false);
      toast(setupOutcomeText(result.outcome));
    });
  }

  return (
    <>
      <Button onClick={show}>Set up deadlines for this service</Button>
      <ConfirmDialog
        open={open}
        title="Set up deadlines for this service?"
        confirmLabel="Set up deadlines"
        pending={pending}
        error={error}
        confirmDisabled={!preview?.canRun}
        onConfirm={confirm}
        onCancel={() => setOpen(false)}
      >
        {preview ? (
          <>
            <ul>
              {setupPreviewLines(preview).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {preview.notes.map((note) => (
              <p key={note} className="foot-note">
                {note}
              </p>
            ))}
          </>
        ) : error ? null : (
          <p className="mut">Checking what will be added…</p>
        )}
      </ConfirmDialog>
    </>
  );
}
