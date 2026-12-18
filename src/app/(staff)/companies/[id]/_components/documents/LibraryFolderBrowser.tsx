"use client";

import { Button, EmptyState, Pager, PathCrumbs } from "@/components/ui";
import { NewFolderForm } from "./NewFolderForm";
import { LibraryFolderRow } from "./LibraryFolderRow";
import type { LibraryFolders } from "./use-library-folders";

export interface LibraryFolderBrowserProps {
  /** The browse state from useLibraryFolders (kept by the chooser, so the place browsed survives a search). */
  folders: LibraryFolders;
  pending: boolean;
  /** The new-folder button is the dialog's one primary action (no suggested folder is left to create). */
  primaryCreate: boolean;
  onLink(id: string): void;
  onCreate(parentId: string, name: string): void;
}

// The folder being browsed in SharePoint: its path, its folders a page at a time (Open or Link each), and a box to make a new folder inside it.
// The path stays even when the listing fails, so the person can still go back.
export function LibraryFolderBrowser({ folders, pending, primaryCreate, onLink, onCreate }: LibraryFolderBrowserProps) {
  const { status, listing, trail, problem } = folders;
  // The last folder read stays on screen, dimmed, while the next one loads, so the pager and a typed name are not lost. It goes when a read fails.
  const loading = status === "loading";
  const shown = status !== "failed" && listing !== null;
  return (
    <div className="stack">
      <h3 className="pk-head">All folders</h3>
      <PathCrumbs crumbs={trail} onJump={(id) => folders.jump(id)} disabled={pending} label="Folder path" />
      {loading ? (
        <p className="foot-note" role="status">
          Looking in SharePoint…
        </p>
      ) : null}
      {status === "failed" ? (
        <div className="tools">
          <p className="form-error" role="alert">
            {problem}
          </p>
          <Button size="sm" onClick={folders.retry}>
            Try again
          </Button>
        </div>
      ) : null}
      {shown ? (
        <div className={loading ? "stack pk-busy" : "stack"} aria-busy={loading}>
          {listing.folders.length === 0 ? <EmptyState title="No folders here." /> : null}
          {listing.folders.length > 0 ? (
            <div className="list">
              {listing.folders.map((folder) => (
                // A row of the folder just left does nothing until the next one has arrived.
                <LibraryFolderRow key={folder.id} folder={folder} pending={pending || loading} onOpen={() => { if (!loading) folders.open(folder.id, folder.name); }} onLink={() => onLink(folder.id)} />
              ))}
            </div>
          ) : null}
          <Pager page={listing.page} pageSize={listing.pageSize} total={listing.total} baseHref="" noun={["folder", "folders"]} label="Folder pages" onPage={folders.setPage} />
          {listing.truncated ? <p className="foot-note">Only the first folders are shown. Search by name to find others.</p> : null}
        </div>
      ) : null}
      {/* Kept while another folder loads or fails, so a typed name stays; it can only be sent once the folder it names is on screen. */}
      {listing !== null ? (
        <NewFolderForm parentName={listing.folder.name} primary={primaryCreate} pending={pending || status !== "done"} onCreate={(name) => onCreate(listing.folder.id, name)} />
      ) : null}
    </div>
  );
}
