"use client";

import { Button, ListRow } from "@/components/ui";

export interface SharePointFolderRowProps {
  name: string;
  onOpen: () => void;
  disabled: boolean;
}

// One folder in the SharePoint listing: its name is a link-style button and so is the Open button; both open the folder.
export function SharePointFolderRow({ name, onOpen, disabled }: SharePointFolderRowProps) {
  return (
    <ListRow
      title={
        // The Open button is the keyboard stop, so the name is not a second one for the same thing.
        <button type="button" className="pk-link" tabIndex={-1} disabled={disabled} onClick={onOpen}>
          {name}
        </button>
      }
      subtitle="Folder"
      right={
        <Button size="sm" aria-label={"Open " + name} disabled={disabled} onClick={onOpen}>
          Open
        </Button>
      }
    />
  );
}
