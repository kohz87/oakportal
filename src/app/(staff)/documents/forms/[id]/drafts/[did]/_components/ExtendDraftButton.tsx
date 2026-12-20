"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { ExtendDraftDialog } from "./ExtendDraftDialog";

export interface ExtendDraftButtonProps {
  formId: string;
  draftId: string;
  /** The draft's current last day (YYYY-MM-DD, Singapore time). The new day must be after it. */
  currentExpiresOn: string;
}

// "Extend..." on the draft's own page: opens the extend dialog.
export function ExtendDraftButton({ formId, draftId, currentExpiresOn }: ExtendDraftButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        Extend...
      </Button>
      <ExtendDraftDialog formId={formId} draftId={draftId} currentExpiresOn={currentExpiresOn} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
