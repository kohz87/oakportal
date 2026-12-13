"use client";

import { useEffect, useState } from "react";
import { Button, EmptyState, ListRow, SearchField } from "@/components/ui";
import type { PickerEntry, PickerListing } from "@/server/sharepoint/picker/list-picker-folder";
import { sharePointFileUrl } from "../_lib/sharepoint-file-url";
import { SharePointFileRow } from "./SharePointFileRow";
import { SharePointSearchResults } from "./SharePointSearchResults";
import { useSharePointSearch } from "./use-sharepoint-search";
import { SharePointPickerBar } from "./SharePointPickerBar";
import { listSharePointFolderAction } from "../actions/list-sharepoint-folder-action";

export interface SharePointPickerProps {
  /** The saved envelope, whose own company decides the folder; null before the first document. */
  envelopeId: string | null;
  /** The company chosen in the wizard (used only before the envelope is saved) (its linked folder is the top), or null for Clients. */
  companyId: string | null;
  busy: boolean;
  onAdd: (items: { id: string; name: string }[]) => void;
}

// Step 1, "SharePoint" (the parent keys it on the company only, so the trail and ticks start again when the company changes, not when the envelope is saved): browse the company's folder (or Clients for an ad hoc envelope), open folders or search below the current one, tick PDFs and add them (ticks are kept across both). The folder the
// browsing may reach is worked out on the server; a copy of each file is made when it is added.
export function SharePointPicker({ envelopeId, companyId, busy, onAdd }: SharePointPickerProps) {
  const [trail, setTrail] = useState<string[]>([]);
  const [listing, setListing] = useState<PickerListing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ticked, setTicked] = useState<Record<string, string>>({});
  const folderId = trail[trail.length - 1];
  const search = useSharePointSearch(envelopeId, companyId, folderId);
  const previewHref = (itemId: string) => sharePointFileUrl({ envelopeId, companyId, itemId });
  useEffect(() => {
    let live = true;
    void listSharePointFolderAction(envelopeId, companyId, folderId).then((result) => {
      if (!live) return;
      setError(result.ok ? null : result.error);
      setListing(result.ok ? result.listing : null);
    });
    return () => {
      live = false;
    };
  }, [envelopeId, companyId, folderId]);
  const open = (entry: PickerEntry) => {
    search.setQuery("");
    setListing(null);
    setTrail([...trail, entry.id]);
  };
  const toggle = (entry: { id: string; name: string }) =>
    setTicked((previous) => {
      const next = { ...previous };
      if (entry.id in next) delete next[entry.id];
      else next[entry.id] = entry.name;
      return next;
    });
  const chosen = Object.entries(ticked).map(([id, name]) => ({ id, name }));
  return (
    <div className="stack">
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <SharePointPickerBar depth={trail.length} folderName={listing?.folder.name ?? null} busy={busy} onBack={() => { search.setQuery(""); setListing(null); setError(null); setTrail(trail.slice(0, -1)); }} />
      <SearchField placeholder="Search this folder and everything in it" value={search.query} onChange={search.setQuery} />
      {search.active ? (
        <SharePointSearchResults
          status={search.status}
          hits={search.hits}
          truncated={search.truncated}
          problem={search.problem}
          ticked={ticked}
          busy={busy}
          previewHref={previewHref}
          onToggle={toggle}
        />
      ) : null}
      {!search.active && !listing && !error ? <p className="foot-note" role="status">Looking in SharePoint…</p> : null}
      {!search.active && listing ? (
        <>
          {listing.entries.length === 0 ? <EmptyState title="Nothing to pick here." description="This folder has no PDFs or folders." /> : null}
          <div className="list">
            {listing.entries.map((entry) =>
              entry.kind === "folder" ? (
                <ListRow key={entry.id} title={entry.name} subtitle="Folder" right={<Button size="sm" onClick={() => open(entry)}>Open</Button>} />
              ) : (
                <SharePointFileRow
                  key={entry.id}
                  name={entry.name}
                  subtitle="PDF"
                  checked={entry.id in ticked}
                  disabled={busy}
                  previewHref={previewHref(entry.id)}
                  onToggle={() => toggle(entry)}
                />
              ),
            )}
          </div>
          {listing.truncated ? <p className="foot-note">This folder is long: only the first files are shown.</p> : null}
        </>
      ) : null}
      <div className="acts end">
        <Button
          variant="primary"
          disabled={busy || chosen.length === 0}
          onClick={() => {
            onAdd(chosen);
            setTicked({});
          }}
        >
          {chosen.length === 0 ? "Add selected" : "Add " + chosen.length + (chosen.length === 1 ? " document" : " documents")}
        </Button>
      </div>
    </div>
  );
}
