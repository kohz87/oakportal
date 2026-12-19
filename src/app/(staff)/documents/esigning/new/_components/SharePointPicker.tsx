"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, EmptyState, Pager, PathCrumbs, SearchField } from "@/components/ui";
import type { FolderCrumb } from "@/lib/sharepoint/folder-crumb";
import type { PickerListing } from "@/server/sharepoint/picker/list-picker-folder";
import { folderCountLine } from "../_lib/folder-count-line";
import { sharePointFileUrl } from "../_lib/sharepoint-file-url";
import { MAX_FOLDER_PAGES, FOLDER_PAGE_SIZE } from "@/lib/sharepoint/sharepoint-constants";
import { SharePointFileRow } from "./SharePointFileRow";
import { SharePointFolderRow } from "./SharePointFolderRow";
import { SharePointNoFolder } from "./SharePointNoFolder";
import { SharePointScopeNote } from "./SharePointScopeNote";
import { SharePointSearchResults } from "./SharePointSearchResults";
import { useSharePointSearch } from "./use-sharepoint-search";
import { listSharePointFolderAction } from "../actions/list-sharepoint-folder-action";

export interface SharePointPickerProps {
  /** The saved envelope, whose own company decides the folder; null before the first document. */
  envelopeId: string | null;
  /** The company chosen in the wizard (used only before the envelope is saved; browsing starts in its linked folder), or null for the clients folder. */
  companyId: string | null;
  busy: boolean;
  /** The person may link a SharePoint folder to the company (edit companies). */
  canLinkFolder: boolean;
  /** The SharePoint files already in the envelope, by item ID. */
  addedSourceIds: ReadonlySet<string>;
  onAdd: (items: { id: string; name: string }[]) => void;
  /** Called once the first answer is in (a list, a notice or an error), so the tab panel can stop holding its height. */
  onSettled?: () => void;
}

const FAILED_TEXT = "SharePoint could not be reached. Try again.";

// Step 1, "SharePoint" (the parent keys it on the company only, so it starts again when the company changes, not when the envelope is saved):
// browse from the company's folder (or the clients folder for an ad hoc envelope) with the path above the list, open folders or search below the
// current one, and add PDFs one at a time. What may be reached is worked out on the server; a copy of each file is made when it is added.
export function SharePointPicker({ envelopeId, companyId, busy, canLinkFolder, addedSourceIds, onAdd, onSettled }: SharePointPickerProps) {
  // The folder shown (undefined is where browsing starts), its page, and the path to it. The path is kept while a folder loads or fails to, so a
  // person is never stranded.
  const [view, setView] = useState<{ folderId: string | undefined; page: number; trail: FolderCrumb[] }>({ folderId: undefined, page: 1, trail: [] });
  const [listing, setListing] = useState<PickerListing | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Null until the first answer. True when the company has no folder linked: a notice takes the place of the search and the list, and
  // linking one here loads the folder again.
  const [unlinked, setUnlinked] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const router = useRouter();
  // The folder whose path has been read; another page of it is asked for without the path.
  const pathRead = useRef<string | null>(null);
  const { folderId, page, trail } = view;
  const search = useSharePointSearch(envelopeId, companyId, folderId);
  // The folder browsing starts in (the first part of the path a person may open): the scope note belongs there only.
  const atStart = folderId === undefined || trail.find((crumb) => !crumb.plain)?.id === listing?.folder.id;
  const previewHref = (itemId: string) => sharePointFileUrl({ envelopeId, companyId, itemId });
  useEffect(() => {
    let live = true;
    setLoading(true);
    const at = folderId ?? "";
    void listSharePointFolderAction(envelopeId, companyId, folderId, page, pathRead.current !== at)
      .then((result) => {
        if (!live) return;
        setLoading(false);
        setError(result.ok ? null : result.error);
        setListing(result.ok ? result.listing : null);
        setUnlinked(result.ok && result.listing === null);
        const read = result.ok ? result.listing : null;
        if (read && read.trail.length > 0) {
          pathRead.current = at;
          setView((previous) => (previous.folderId === folderId ? { ...previous, trail: read.trail } : previous));
        }
      })
      .catch(() => {
        if (!live) return;
        setLoading(false);
        setError(FAILED_TEXT);
        setListing(null);
        setUnlinked(false);
      });
    return () => {
      live = false;
    };
  }, [envelopeId, companyId, folderId, page, reload]);
  const answered = unlinked !== null;
  useEffect(() => {
    if (answered) onSettled?.();
  }, [answered, onSettled]);
  // A move to another folder drops the list on screen; a page change keeps it, dimmed, until the next page arrives.
  const show = (next: string, path: FolderCrumb[]) => {
    search.setQuery("");
    setListing(null);
    setError(null);
    setView({ folderId: next, page: 1, trail: path });
  };
  const again = () => {
    setError(null);
    setReload((count) => count + 1);
  };
  // Nothing to search or add until it is known that there is a folder.
  if (unlinked === null) return <p className="foot-note" role="status">Looking in SharePoint…</p>;
  if (unlinked && companyId) {
    return (
      <SharePointNoFolder
        companyId={companyId}
        canLinkFolder={canLinkFolder}
        onLinked={() => {
          pathRead.current = null;
          setView({ folderId: undefined, page: 1, trail: [] });
          search.setQuery("");
          setError(null);
          setListing(null);
          setUnlinked(null);
          setReload((count) => count + 1);
          // Step 4 names the folder signed copies go to, which comes with the page.
          router.refresh();
        }}
      />
    );
  }
  return (
    <div className="stack form-gap">
      <PathCrumbs crumbs={trail} onJump={(id, index) => show(id, trail.slice(0, index + 1))} disabled={busy} />
      {error ? (
        <div className="tools">
          <p className="form-error" role="alert">
            {error}
          </p>
          <Button size="sm" disabled={busy} onClick={again}>
            Try again
          </Button>
        </div>
      ) : null}
      <SearchField placeholder="Search this folder and everything in it" value={search.query} onChange={search.setQuery} />
      {search.active ? (
        <SharePointSearchResults
          status={search.status}
          hits={search.hits}
          truncated={search.truncated}
          problem={search.problem}
          total={search.total}
          page={search.page}
          pageSize={search.pageSize}
          onPage={search.setPage}
          addedSourceIds={addedSourceIds}
          busy={busy}
          previewHref={previewHref}
          onAdd={(entry) => onAdd([entry])}
        />
      ) : null}
      {!search.active && !listing && !error ? <p className="foot-note" role="status">Looking in SharePoint…</p> : null}
      {!search.active && listing ? (
        <div className={loading ? "stack pk-busy" : "stack"} aria-busy={loading}>
          {companyId === null && atStart ? (
            <SharePointScopeNote folderName={listing.folder.name} entries={listing.entries} total={listing.total} more={listing.truncated} />
          ) : listing.total > 0 ? (
            <p className="foot-note">{folderCountLine(listing.entries, listing.total, listing.truncated) + "."}</p>
          ) : null}
          {listing.entries.length === 0 ? <EmptyState title="Nothing to pick here." description="This folder has no PDFs or folders." /> : null}
          <div className="list">
            {listing.entries.map((entry) =>
              entry.kind === "folder" ? (
                <SharePointFolderRow key={entry.id} name={entry.name} disabled={busy} onOpen={() => show(entry.id, [...trail, { id: entry.id, name: entry.name }])} />
              ) : (
                <SharePointFileRow
                  key={entry.id}
                  name={entry.name}
                  subtitle="PDF"
                  added={addedSourceIds.has(entry.id)}
                  disabled={busy}
                  previewHref={previewHref(entry.id)}
                  onAdd={() => onAdd([{ id: entry.id, name: entry.name }])}
                />
              ),
            )}
          </div>
          <Pager page={listing.page} pageSize={listing.pageSize} total={listing.total} baseHref="" noun={["item", "items"]} label="Folder pages" more={listing.truncated} onPage={(next) => setView((previous) => ({ ...previous, page: next }))} />
          {listing.truncated ? <p className="foot-note">{"This folder holds more than " + (MAX_FOLDER_PAGES * FOLDER_PAGE_SIZE).toLocaleString("en-SG") + " items, so not all are listed. Search to find the rest."}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
