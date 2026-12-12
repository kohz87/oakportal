"use client";

import { EmptyState } from "@/components/ui";
import type { PickerHit } from "@/server/sharepoint/picker/search-picker-folder";
import { SharePointFileRow } from "./SharePointFileRow";

export interface SharePointSearchResultsProps {
  status: "idle" | "loading" | "done" | "failed";
  hits: PickerHit[];
  truncated: boolean;
  problem: string;
  /** The ticked files, by item ID. */
  ticked: Record<string, string>;
  busy: boolean;
  previewHref: (id: string) => string;
  onToggle: (entry: { id: string; name: string }) => void;
}

// The results of a SharePoint search in place of the folder listing: a status line while it runs, the failure in plain words, "No PDF matches",
// or the matching PDFs with the folder each sits in.
export function SharePointSearchResults({ status, hits, truncated, problem, ticked, busy, previewHref, onToggle }: SharePointSearchResultsProps) {
  if (status === "idle") return null;
  if (status === "loading") return <p className="foot-note" role="status">Searching SharePoint…</p>;
  if (status === "failed") return <p className="form-error" role="alert">{problem}</p>;
  return (
    <div className="stack">
      {hits.length === 0 ? (
        <EmptyState title="No PDF matches" description="Try another word, or open a folder." />
      ) : (
        <div className="list">
          {hits.map((hit) => (
            <SharePointFileRow
              key={hit.id}
              name={hit.name}
              subtitle={hit.folderName ? "in " + hit.folderName : "In this folder"}
              checked={hit.id in ticked}
              disabled={busy}
              previewHref={previewHref(hit.id)}
              onToggle={() => onToggle({ id: hit.id, name: hit.name })}
            />
          ))}
        </div>
      )}
      {truncated ? <p className="foot-note">Only the first matches are shown. Type more to narrow them.</p> : null}
    </div>
  );
}
