"use client";

import { EmptyState, Pager } from "@/components/ui";
import type { LibraryHit } from "@/server/sharepoint/library-folder-types";
import { LibraryFolderRow } from "./LibraryFolderRow";
import type { LibrarySearch } from "./use-library-search";

export interface LibraryFolderResultsProps {
  search: LibrarySearch;
  pending: boolean;
  onOpen(hit: LibraryHit): void;
  onLink(id: string): void;
}

// The folders found by name, with the path each sits under. Open goes to the folder (the search is then cleared by the caller); Link links it.
export function LibraryFolderResults({ search, pending, onOpen, onLink }: LibraryFolderResultsProps) {
  if (search.status === "idle") return null;
  // The last results stay, dimmed, while the next page or text is searched.
  const loading = search.status === "loading";
  if (loading && search.hits.length === 0) {
    return (
      <p className="foot-note" role="status">
        Searching SharePoint…
      </p>
    );
  }
  if (search.status === "failed") {
    return (
      <p className="form-error" role="alert">
        {search.problem}
      </p>
    );
  }
  // Nothing placed but some left out: say the search was cut short, not that nothing matches.
  if (search.hits.length === 0 && search.truncated) return <EmptyState title="Too many matches to check" description="Type more to narrow them." />;
  if (search.hits.length === 0) return <EmptyState title="No folder matches" description="Try another word." />;
  return (
    <div className={loading ? "stack pk-busy" : "stack"} aria-busy={loading}>
      <div className="list">
        {search.hits.map((hit) => (
          <LibraryFolderRow key={hit.id} folder={hit} subtitle={hit.path} pending={pending || loading} onOpen={() => { if (!loading) onOpen(hit); }} onLink={() => onLink(hit.id)} />
        ))}
      </div>
      <Pager page={search.page} pageSize={search.pageSize} total={search.total} baseHref="" noun={["folder", "folders"]} label="Folder pages" onPage={search.setPage} />
      {search.truncated ? <p className="foot-note">Only the first matches are shown. Type more to narrow them.</p> : null}
    </div>
  );
}
