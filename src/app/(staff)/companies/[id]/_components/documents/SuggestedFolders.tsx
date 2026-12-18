"use client";

import { Button, EmptyState, ListRow } from "@/components/ui";
import type { FolderCandidates } from "@/server/sharepoint/company-folder-types";

export interface SuggestedFoldersProps {
  found: FolderCandidates;
  pending: boolean;
  onLink(id: string): void;
  onCreate(): void;
}

// The folders under the clients folder that look like this company's, each with Link (or Linked, for the one already linked). The create button
// is offered only when no folder of the suggested name is there yet: a folder that is there is linked, never made again.
export function SuggestedFolders({ found, pending, onLink, onCreate }: SuggestedFoldersProps) {
  return (
    <div className="stack">
      <h3 className="pk-head">Suggested for this company</h3>
      {found.hasClientsFolder ? null : (
        <p className="foot-note">{"There is no " + found.clientsName + " folder in SharePoint yet. Creating this company's folder makes it."}</p>
      )}
      {found.hasClientsFolder && found.choices.length === 0 ? (
        <EmptyState title="No folder found." description={"Nothing under " + found.clientsName + " looks like “" + found.searchTerm + "”."} />
      ) : null}
      {found.choices.map((choice) => (
        <ListRow
          key={choice.id}
          title={choice.name}
          right={
            choice.id === found.linkedFolderId ? (
              <Button size="sm" icon="check" disabled>
                Linked
              </Button>
            ) : (
              <Button size="sm" disabled={pending} onClick={() => onLink(choice.id)}>
                Link
              </Button>
            )
          }
        />
      ))}
      {found.suggestedExists ? null : (
        <div>
          <Button variant="primary" disabled={pending} onClick={() => onCreate()}>
            {"Create " + found.clientsName + " › " + found.newFolderName}
          </Button>
        </div>
      )}
    </div>
  );
}
