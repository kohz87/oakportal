"use client";

import { useState, useTransition } from "react";
import { Button, ConfirmDialog } from "@/components/ui";
import { discardDraftAction } from "../../[id]/actions/discard-draft-action";
import { ESIGNING_LIST_HREF } from "../_lib/esigning-list-href";

// Discards a draft that was never sent, after a confirmation. The way back is where the person came from, or the list when that is the discarded draft's own page.
export function DiscardDraftButton({ envelopeId, backHref = ESIGNING_LIST_HREF }: { envelopeId: string; backHref?: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  function discard() {
    const form = new FormData();
    form.set("envelopeId", envelopeId);
    form.set("next", backHref.split("?")[0] === "/documents/esigning/" + envelopeId ? ESIGNING_LIST_HREF : backHref);
    startTransition(async () => {
      // On success the action sends the browser back where the person came from.
      const result = await discardDraftAction({ ok: true }, form);
      if (!result.ok) setError(result.error);
    });
  }
  return (
    <>
      <Button variant="danger" aria-label="Discard draft" onClick={() => setOpen(true)}>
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
        onConfirm={discard}
        onCancel={() => setOpen(false)}
      >
        <p className="mut">The draft, with its documents and signers, cannot be opened again or recovered. Uploaded files are not deleted from storage.</p>
      </ConfirmDialog>
    </>
  );
}
