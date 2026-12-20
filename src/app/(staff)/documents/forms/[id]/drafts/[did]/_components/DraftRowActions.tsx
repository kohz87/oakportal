"use client";

import { useState } from "react";
import { MoreMenu } from "@/components/ui";
import { DeleteDraftDialog } from "./DeleteDraftDialog";
import { ExtendDraftDialog } from "./ExtendDraftDialog";

export interface DraftRowActionsProps {
  formId: string;
  row: { id: string; expiresOn: string; who: string };
  /** The person may extend (forms update). */
  canExtend: boolean;
  /** The person may delete (forms delete). */
  canDelete: boolean;
}

// The per-row actions on the drafts table: extend and delete, in the row's More menu. A menu item closes the menu and opens its dialog,
// which is drawn outside the menu so a press inside the dialog never counts as a press outside the menu. Opening the draft is the row link.
export function DraftRowActions({ formId, row, canExtend, canDelete }: DraftRowActionsProps) {
  const [dialog, setDialog] = useState<"extend" | "delete" | null>(null);
  if (!canExtend && !canDelete) return null;
  return (
    <>
      <MoreMenu label={"Actions for " + row.who}>
        {(closeMenu) => (
          <>
            {canExtend ? (
              <button type="button" onClick={() => { closeMenu(); setDialog("extend"); }}>Extend...</button>
            ) : null}
            {canDelete ? (
              <button type="button" onClick={() => { closeMenu(); setDialog("delete"); }}>Delete...</button>
            ) : null}
          </>
        )}
      </MoreMenu>
      <ExtendDraftDialog formId={formId} draftId={row.id} currentExpiresOn={row.expiresOn} open={dialog === "extend"} onClose={() => setDialog(null)} />
      <DeleteDraftDialog formId={formId} draftId={row.id} open={dialog === "delete"} onClose={() => setDialog(null)} />
    </>
  );
}
