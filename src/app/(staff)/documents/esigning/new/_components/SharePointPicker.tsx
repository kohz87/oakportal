"use client";

import { useEffect, useState } from "react";
import { Button, EmptyState, ListRow } from "@/components/ui";
import type { PickerEntry, PickerListing } from "@/server/sharepoint/picker/list-picker-folder";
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

// Step 1, "SharePoint" (the parent keys it on the company only, so the trail and ticks start again when the company changes, not when the envelope is saved): browse the company's folder (or Clients for an ad hoc envelope), open folders, tick PDFs and add them. The folder the
// browsing may reach is worked out on the server; a copy of each file is made when it is added.
export function SharePointPicker({ envelopeId, companyId, busy, onAdd }: SharePointPickerProps) {
  const [trail, setTrail] = useState<string[]>([]);
  const [listing, setListing] = useState<PickerListing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ticked, setTicked] = useState<Record<string, string>>({});
  const folderId = trail[trail.length - 1];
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
    setListing(null);
    setTrail([...trail, entry.id]);
  };
  const toggle = (entry: PickerEntry) =>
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
      <SharePointPickerBar depth={trail.length} folderName={listing?.folder.name ?? null} busy={busy} onBack={() => { setListing(null); setError(null); setTrail(trail.slice(0, -1)); }} />
      {!listing && !error ? <p className="foot-note">Looking in SharePoint…</p> : null}
      {listing ? (
        <>
          {listing.entries.length === 0 ? <EmptyState title="Nothing to pick here." description="This folder has no PDFs or folders." /> : null}
          {listing.entries.map((entry) =>
            entry.kind === "folder" ? (
              <ListRow key={entry.id} title={entry.name} subtitle="Folder" right={<Button size="sm" onClick={() => open(entry)}>Open</Button>} />
            ) : (
              <ListRow
                key={entry.id}
                title={entry.name}
                subtitle="PDF"
                right={
                  <label className="row-center">
                    <input type="checkbox" checked={entry.id in ticked} onChange={() => toggle(entry)} disabled={busy} />
                    <span>Pick</span>
                  </label>
                }
              />
            ),
          )}
          {listing.truncated ? <p className="foot-note">This folder is long: only the first files are shown.</p> : null}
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
        </>
      ) : null}
    </div>
  );
}
