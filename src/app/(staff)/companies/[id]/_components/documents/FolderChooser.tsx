"use client";

import { useEffect, useState, useTransition } from "react";
import { Button, EmptyState, ListRow } from "@/components/ui";
import type { FolderCandidates } from "@/server/sharepoint/company-folder-types";
import { createSharePointFolderAction } from "../../actions/create-sharepoint-folder-action";
import { findSharePointFoldersAction } from "../../actions/find-sharepoint-folders-action";
import { linkSharePointFolderAction } from "../../actions/link-sharepoint-folder-action";

export interface FolderChooserProps {
  companyId: string;
  onDone: () => void;
}

// Inside the dialog: the folders under Clients that look like this company's (pick one), or a new Clients › <company> folder. Loads when it opens.
export function FolderChooser({ companyId, onDone }: FolderChooserProps) {
  const [found, setFound] = useState<FolderCandidates | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => {
    let live = true;
    void findSharePointFoldersAction(companyId).then((result) => {
      if (!live) return;
      if (result.ok) setFound(result.candidates);
      else setError(result.error);
    });
    return () => {
      live = false;
    };
  }, [companyId]);
  const run = (task: () => ReturnType<typeof createSharePointFolderAction>) =>
    start(async () => {
      setError(null);
      const result = await task();
      if (result.ok) onDone();
      else setError(result.error);
    });
  return (
    <div className="stack">
      {found === null && error === null ? <p className="foot-note">Looking in SharePoint…</p> : null}
      {found && found.choices.length === 0 ? (
        <EmptyState title="No folder found." description={"Nothing under Clients looks like “" + found.searchTerm + "”."} />
      ) : null}
      {found?.choices.map((choice) => (
        <ListRow
          key={choice.id}
          title={choice.name}
          right={
            <Button size="sm" disabled={pending} onClick={() => run(() => linkSharePointFolderAction(companyId, choice.id))}>
              Link
            </Button>
          }
        />
      ))}
      {found ? (
        <Button variant="primary" disabled={pending} onClick={() => run(() => createSharePointFolderAction(companyId))}>
          {"Create Clients › " + found.newFolderName}
        </Button>
      ) : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
