"use client";

import Link from "next/link";
import { MoreMenu } from "@/components/ui";
import { ArchiveToggleForm } from "./ArchiveToggleForm";
import { RenameForm } from "./RenameForm";

export interface GeneratedMoreMenuProps {
  documentId: string;
  title: string;
  archived: boolean;
  /** "Finalized 2 days ago by Mei Ling Tan", or null while it is a draft. */
  finalizedNote: string | null;
  vaultDocumentId: string | null;
}

// The "…" menu in the header: rename, archive or unarchive, the finalized note and the vault copy.
export function GeneratedMoreMenu({ documentId, title, archived, finalizedNote, vaultDocumentId }: GeneratedMoreMenuProps) {
  return (
    <MoreMenu label="More actions">
      {() => (
        <div className="pop-form">
          <RenameForm documentId={documentId} title={title} />
          <ArchiveToggleForm documentId={documentId} archived={archived} />
          {archived ? <span className="foot-note">Archived documents are hidden from the default list.</span> : null}
          {finalizedNote ? <span className="foot-note">{finalizedNote}</span> : null}
          {vaultDocumentId ? <Link href={"/documents/vault/" + vaultDocumentId}>Open the vault copy</Link> : null}
        </div>
      )}
    </MoreMenu>
  );
}
