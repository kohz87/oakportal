"use client";

import { startTransition, useActionState, useState } from "react";
import { Button, ConfirmDialog } from "@/components/ui";
import { useToastedAction } from "../../../../_shared/use-toasted-action";
import { previewRemindersAction } from "../actions/preview-reminders-action";
import { remindSignersAction } from "../actions/remind-signers-action";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-idle-state";

type Preview = Awaited<ReturnType<typeof previewRemindersAction>>;

// Header button: first shows who will be emailed and who will be skipped, then emails the waiting signers their existing link
// again (each at most once an hour; links and access-code locks are untouched). The outcome shows as a toast, so a long note never
// stretches the button in the page header.
export function SendReminderButton({ envelopeId }: { envelopeId: string }) {
  const notify = useToastedAction(remindSignersAction, (result) => (result.ok ? (result.message ?? null) : result.error));
  const [, formAction, pending] = useActionState(notify, IDLE_ESIGNING_STATE);
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  async function show() {
    setPreview(null);
    setOpen(true);
    // The call itself can fail (offline, or during an update): say so instead of loading for ever.
    const failed: Preview = { ok: false, error: "The list could not be loaded. Check your connection and try again." };
    setPreview(await previewRemindersAction(envelopeId).catch(() => failed));
  }
  function confirm() {
    setOpen(false);
    const formData = new FormData();
    formData.set("envelopeId", envelopeId);
    startTransition(() => formAction(formData));
  }
  return (
    <>
      <Button variant="primary" disabled={pending} onClick={() => void show()}>
        Send reminder
      </Button>
      <ConfirmDialog
        open={open}
        title="Send a reminder"
        confirmLabel="Send reminder"
        confirmDisabled={!preview?.ok || preview.send.length === 0}
        error={preview && !preview.ok ? preview.error : null}
        onConfirm={confirm}
        onCancel={() => setOpen(false)}
      >
        {!preview ? <p>Loading...</p> : null}
        {preview?.ok ? (
          <>
            <p>{preview.send.length > 0 ? "Will be emailed:" : "Nobody will be emailed."}</p>
            <ul>
              {preview.send.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {preview.skipped.length > 0 ? (
              <>
                <p>Skipped:</p>
                <ul>
                  {preview.skipped.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </>
        ) : null}
      </ConfirmDialog>
    </>
  );
}
