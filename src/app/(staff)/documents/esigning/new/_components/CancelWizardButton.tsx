"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, ButtonLink, Dialog } from "@/components/ui";
import { discardDraftAction } from "../../[id]/actions/discard-draft-action";

// Cancel on a wizard with nothing saved just leaves. Once a draft exists it asks: keep the draft, or discard it.
export function CancelWizardButton({ envelopeId }: { envelopeId: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  if (!envelopeId) return <ButtonLink href="/documents/esigning">Cancel</ButtonLink>;
  function discard(id: string) {
    const form = new FormData();
    form.set("envelopeId", id);
    startTransition(async () => {
      // On success the action sends the browser back to the list.
      const result = await discardDraftAction({ ok: true }, form);
      if (!result.ok) setError(result.error);
    });
  }
  return (
    <>
      <Button onClick={() => setOpen(true)}>Cancel</Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Leave this envelope?">
        <h2>Leave this envelope?</h2>
        <p className="mut">Steps you have finished are saved. Keep it to finish later, or discard it if you no longer need it.</p>
        {error ? <p role="alert" className="form-error">{error}</p> : null}
        <div className="acts">
          <Button onClick={() => setOpen(false)}>Continue editing</Button>
          <Button onClick={() => router.push("/documents/esigning")}>Keep draft</Button>
          <Button variant="danger" disabled={pending} onClick={() => discard(envelopeId)}>
            Discard draft
          </Button>
        </div>
      </Dialog>
    </>
  );
}
