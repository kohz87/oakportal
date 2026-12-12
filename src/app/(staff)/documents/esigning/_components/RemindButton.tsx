"use client";

import { startTransition, useActionState, useState } from "react";
import { Button, ConfirmDialog } from "@/components/ui";
import { IDLE_ESIGNING_STATE } from "../[id]/_lib/esigning-idle-state";
import { previewRemindersAction } from "../[id]/actions/preview-reminders-action";
import { remindSignersAction } from "../[id]/actions/remind-signers-action";
import { useToastedAction } from "../../../_shared/use-toasted-action";

type Preview = Awaited<ReturnType<typeof previewRemindersAction>>;

// The list's "Remind" button: first shows who will be emailed and who will be skipped, then emails the waiting signers their existing
// link again (each at most once an hour). Only Send reminder in the dialog sends anything. The same flow as the envelope page's button.
export function RemindButton({
  envelopeId,
  title,
}: {
  envelopeId: string;
  title: string;
}) {
  const notify = useToastedAction(remindSignersAction, (result) =>
    result.ok ? (result.message ?? null) : result.error,
  );
  const [, formAction, pending] = useActionState(notify, IDLE_ESIGNING_STATE);
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  async function show() {
    setPreview(null);
    setOpen(true);
    // The call itself can fail (offline, or during an update): say so instead of loading for ever.
    const failed: Preview = {
      ok: false,
      error:
        "The list could not be loaded. Check your connection and try again.",
    };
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
      <Button
        size="sm"
        disabled={pending}
        aria-label={"Remind " + title}
        onClick={() => void show()}
      >
        Remind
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
            <p>
              {preview.send.length > 0
                ? "Will be emailed:"
                : "Nobody will be emailed."}
            </p>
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
