"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Button, MoreMenu } from "@/components/ui";
import { ArchiveToggleForm } from "./ArchiveToggleForm";
import { RenameDialog } from "./RenameDialog";

export interface GeneratedMoreMenuProps {
  documentId: string;
  title: string;
  archived: boolean;
  /** "Finalized 2 days ago by Mei Ling Tan", or null while it is a draft. */
  finalizedNote: string | null;
  vaultDocumentId: string | null;
}

// The "…" menu in the header: rename (opens a dialog), archive or unarchive, the finalized note and the vault copy.
// Opening the menu changes nothing; the name is only saved from the dialog's Save button.
export function GeneratedMoreMenu({ documentId, title, archived, finalizedNote, vaultDocumentId }: GeneratedMoreMenuProps) {
  const [renaming, setRenaming] = useState(false);
  const closeRename = useCallback(() => setRenaming(false), []);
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
            <ArchiveToggleForm documentId={documentId} archived={archived} />
            {archived ? <span className="foot-note">Archived documents are hidden from the default list.</span> : null}
            {finalizedNote ? <span className="foot-note">{finalizedNote}</span> : null}
            {vaultDocumentId ? <Link href={"/documents/vault/" + vaultDocumentId}>Open the vault copy</Link> : null}
          </div>
        )}
      </MoreMenu>
      <RenameDialog open={renaming} onClose={closeRename} documentId={documentId} title={title} />
    </>
  );
}
