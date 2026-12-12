"use client";

import { startTransition, useActionState, useState } from "react";
import { Button, ConfirmDialog } from "@/components/ui";
import { IDLE_ESIGNING_STATE } from "../[id]/_lib/esigning-idle-state";
import { previewRowReminderAction, type RowReminderPreview } from "../[id]/actions/preview-row-reminder-action";
import { remindSignersAction } from "../[id]/actions/remind-signers-action";
import { useToastedAction } from "../../../_shared/use-toasted-action";
import { RemindChoices } from "./RemindChoices";

// The list's "Remind" button: first shows who will be emailed and who will not (with their links to copy), then emails the waiting
// signers their existing link again (each at most once an hour). Only Send reminder in the dialog sends anything, and it is only
// there when at least one email would go out.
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
  const [preview, setPreview] = useState<RowReminderPreview | null>(null);
  async function show() {
    setPreview(null);
    setOpen(true);
    // The call itself can fail (offline, or during an update): say so instead of loading for ever.
    const failed: RowReminderPreview = {
      ok: false,
      error:
        "The list could not be loaded. Check your connection and try again.",
    };
    setPreview(await previewRowReminderAction(envelopeId).catch(() => failed));
  }
  const sends = preview?.ok === true && preview.send.length > 0;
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
        className="esg-act"
        disabled={pending}
        aria-label={"Remind " + title}
        onClick={() => void show()}
      >
        Remind
      </Button>
      <ConfirmDialog
        open={open}
        title={sends ? "Send a reminder" : "Remind signers"}
        confirmLabel="Send reminder"
        confirmHidden={!sends}
        cancelLabel={sends ? "Cancel" : "Close"}
        error={preview && !preview.ok ? preview.error : null}
        onConfirm={confirm}
        onCancel={() => setOpen(false)}
      >
        {!preview ? <p>Loading...</p> : null}
        {preview?.ok ? <RemindChoices envelopeId={envelopeId} preview={preview} /> : null}
      </ConfirmDialog>
    </>
  );
}
