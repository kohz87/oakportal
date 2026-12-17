"use client";

import { EmptyState } from "@/components/ui";
import { LinkFolderButton } from "../../../../companies/[id]/_components/documents/LinkFolderButton";

export interface SharePointNoFolderProps {
  companyId: string;
  canLinkFolder: boolean;
  onLinked: () => void;
}

// The SharePoint tab for a company with no folder linked: a calm notice, with "Link a folder" for someone who may link one here.
// Only the sentence is a live region, so the linking dialog is not read out as one.
export function SharePointNoFolder({ companyId, canLinkFolder, onLinked }: SharePointNoFolderProps) {
  return (
    <div className="stack esg-no-folder">
      <div role="status">
        <EmptyState
          title="No SharePoint folder linked yet."
          description={
            canLinkFolder
              ? "Link this company's folder to pick files from it."
              : "Ask someone who can edit companies to link one on the company's Documents tab."
          }
        />
      </div>
      {canLinkFolder ? (
        <div className="acts">
          <LinkFolderButton companyId={companyId} label="Link a folder" onLinked={onLinked} />
        </div>
      ) : null}
    </div>
  );
}
