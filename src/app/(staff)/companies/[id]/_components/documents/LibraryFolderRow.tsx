"use client";

import { Button, ListRow } from "@/components/ui";
import type { LibraryFolder } from "@/server/sharepoint/library-folder-types";

export interface LibraryFolderRowProps {
  folder: LibraryFolder;
  /** The path or other line under the name, for a search result. */
  subtitle?: string;
  pending: boolean;
  onOpen(): void;
  onLink(): void;
}

// One folder in the SharePoint dialog: Open to look inside, then Link (or Linked, when it is the company's folder already). A folder that cannot
// be linked has no Link button.
export function LibraryFolderRow({ folder, subtitle, pending, onOpen, onLink }: LibraryFolderRowProps) {
  return (
    <ListRow
      title={folder.name}
      subtitle={subtitle}
      right={
        <span className="row-center">
          <Button size="sm" aria-label={"Open " + folder.name} onClick={onOpen}>
            Open
          </Button>
          {folder.linked ? (
            <Button size="sm" icon="check" disabled>
              Linked
            </Button>
          ) : folder.linkable ? (
            <Button size="sm" aria-label={"Link " + folder.name} disabled={pending} onClick={onLink}>
              Link
            </Button>
          ) : null}
        </span>
      }
    />
  );
}
