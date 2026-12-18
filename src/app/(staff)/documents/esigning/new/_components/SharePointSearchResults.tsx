"use client";

import { EmptyState, Pager } from "@/components/ui";
import type { PickerHit } from "@/server/sharepoint/picker/search-picker-folder";
import { SharePointFileRow } from "./SharePointFileRow";

export interface SharePointSearchResultsProps {
  status: "idle" | "loading" | "done" | "failed";
  hits: PickerHit[];
  truncated: boolean;
  problem: string;
  total: number;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  /** The files already in the envelope, by item ID. */
  addedSourceIds: ReadonlySet<string>;
  busy: boolean;
  previewHref: (id: string) => string;
  onAdd: (entry: { id: string; name: string }) => void;
}

// The results of a SharePoint search in place of the folder listing: a status line while it runs, the failure in plain words, "No PDF matches",
// or the matching PDFs with the folder each sits in.
export function SharePointSearchResults({ status, hits, truncated, problem, total, page, pageSize, onPage, addedSourceIds, busy, previewHref, onAdd }: SharePointSearchResultsProps) {
  if (status === "idle") return null;
  // The last results stay, dimmed, while the next page or text is searched.
  if (status === "loading" && hits.length === 0) return <p className="foot-note" role="status">Searching SharePoint…</p>;
  if (status === "failed") return <p className="form-error" role="alert">{problem}</p>;
  return (
    <div className={status === "loading" ? "stack pk-busy" : "stack"} aria-busy={status === "loading"}>
      {hits.length === 0 ? (
        <EmptyState title="No PDF matches" description="Try another word, or open a folder." />
      ) : (
        <div className="list">
          {hits.map((hit) => (
            <SharePointFileRow
              key={hit.id}
              name={hit.name}
              subtitle={hit.folderName ? "in " + hit.folderName : "In this folder"}
              added={addedSourceIds.has(hit.id)}
              disabled={busy || status === "loading"}
              previewHref={previewHref(hit.id)}
              onAdd={() => onAdd({ id: hit.id, name: hit.name })}
            />
          ))}
        </div>
      )}
      <Pager page={page} pageSize={pageSize} total={total} baseHref="" noun={["file", "files"]} label="Search result pages" onPage={onPage} />
      {truncated ? <p className="foot-note">Only the first matches are shown. Type more to narrow them.</p> : null}
    </div>
  );
}
