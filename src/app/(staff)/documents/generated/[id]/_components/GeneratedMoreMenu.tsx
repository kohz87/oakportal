"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Button, ButtonLink, MoreMenu } from "@/components/ui";
import { ArchiveToggleForm } from "./ArchiveToggleForm";
import { DeleteDocumentDialog } from "./DeleteDocumentDialog";
import { RenameDialog } from "./RenameDialog";
import type { DeleteBlocker } from "@/server/generation/load-delete-blockers";

export interface GeneratedMoreMenuProps {
  documentId: string;
  title: string;
  archived: boolean;
  /** "Finalised 2 days ago by ZZ UX TEST Reviewer", or null while it is a draft. */
  finalizedNote: string | null;
  /** Where a signed document is sent for signing again; null for one that is not signed (its page has the button). */
  sendAgainHref: string | null;
  /** Where its details and envelopes are; null when they are on this page. */
  detailsHref?: string | null;
  vaultDocumentId: string | null;
  canDelete: boolean;
  /** Why it cannot be deleted yet; the dialog says so. */
  deleteBlocker: DeleteBlocker | null;
}

// The "…" menu in the header: rename and delete (each opens a dialog), sending a signed document again, archive or unarchive, the finalised note and the vault copy.
// Opening the menu changes nothing; the name is only saved from the dialog's Save button.
export function GeneratedMoreMenu({ documentId, title, archived, finalizedNote, sendAgainHref, detailsHref = null, vaultDocumentId, canDelete, deleteBlocker }: GeneratedMoreMenuProps) {
  const [renaming, setRenaming] = useState(false);
  const closeRename = useCallback(() => setRenaming(false), []);
  const [deleting, setDeleting] = useState(false);
  const closeDelete = useCallback(() => setDeleting(false), []);
  return (
    <>
      <MoreMenu label="More actions">
        {(close) => (
          <div className="pop-form">
            <Button
              icon="pen"
              onClick={() => {
                close();
                setRenaming(true);
              }}
            >
              Rename
            </Button>
            {detailsHref ? <ButtonLink href={detailsHref}>Details and envelopes</ButtonLink> : null}
            {sendAgainHref ? <ButtonLink href={sendAgainHref} icon="pen">Send again for signing</ButtonLink> : null}
            {/* An archived document has Unarchive as its main button, outside the menu. */}
            {archived ? null : <ArchiveToggleForm documentId={documentId} archived={false} />}
            {canDelete ? (
              <Button
                variant="danger"
                onClick={() => {
                  close();
                  setDeleting(true);
                }}
              >
                Delete
              </Button>
            ) : null}
            {archived ? <span className="foot-note">Archived documents are hidden from the default list.</span> : null}
            {finalizedNote ? <span className="foot-note">{finalizedNote}</span> : null}
            {vaultDocumentId ? <Link href={"/documents/vault/" + vaultDocumentId}>Open the vault copy</Link> : null}
          </div>
        )}
      </MoreMenu>
      <RenameDialog open={renaming} onClose={closeRename} documentId={documentId} title={title} />
      {deleting ? <DeleteDocumentDialog open onClose={closeDelete} documentId={documentId} title={title} blocker={deleteBlocker} /> : null}
    </>
  );
}
