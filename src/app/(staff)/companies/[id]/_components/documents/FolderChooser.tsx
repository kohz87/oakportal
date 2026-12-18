"use client";

import { useEffect, useState, useTransition } from "react";
import { SearchField } from "@/components/ui";
import type { FolderCandidates } from "@/server/sharepoint/company-folder-types";
import { createSharePointFolderAction } from "../../actions/create-sharepoint-folder-action";
import { createSharePointLibraryFolderAction } from "../../actions/create-sharepoint-library-folder-action";
import { findSharePointFoldersAction } from "../../actions/find-sharepoint-folders-action";
import { linkSharePointFolderAction } from "../../actions/link-sharepoint-folder-action";
import { LibraryFolderBrowser } from "./LibraryFolderBrowser";
import { LibraryFolderResults } from "./LibraryFolderResults";
import { SuggestedFolders } from "./SuggestedFolders";
import { useLibraryFolders } from "./use-library-folders";
import { useLibrarySearch } from "./use-library-search";

export interface FolderChooserProps {
  companyId: string;
  onDone: () => void;
}

const FAILED_TEXT = "SharePoint could not be reached. Try again.";

// Inside the dialog: a search for any folder in the clients folder by name; else the folders that look like this company's (or a new folder with
// its name), and the clients folder to browse, with a box for a new folder of any name. Loads when it opens.
export function FolderChooser({ companyId, onDone }: FolderChooserProps) {
  const [found, setFound] = useState<FolderCandidates | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const folders = useLibraryFolders(companyId);
  const search = useLibrarySearch(companyId);
  useEffect(() => {
    let live = true;
    void findSharePointFoldersAction(companyId)
      .then((result) => {
        if (!live) return;
        if (result.ok) setFound(result.candidates);
        else setLookupError(result.error);
      })
      .catch(() => {
        if (live) setLookupError(FAILED_TEXT);
      });
    return () => {
      live = false;
    };
  }, [companyId]);
  const run = (task: () => ReturnType<typeof createSharePointFolderAction>) =>
    start(async () => {
      setError(null);
      try {
        const result = await task();
        if (result.ok) onDone();
        else setError(result.error);
      } catch {
        setError(FAILED_TEXT);
      }
    });
  // A library with no clients folder yet has nothing to search or browse: only this company's folder can be made.
  const noClientsFolder = found !== null && !found.hasClientsFolder;
  const link = (id: string) => run(() => linkSharePointFolderAction(companyId, id));
  return (
    <div className="stack">
      {noClientsFolder ? null : <SearchField placeholder="Search SharePoint folders by name" value={search.query} onChange={search.setQuery} />}
      {/* Above the lists, so it is seen without scrolling to the end of a long folder. */}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {search.active ? (
        <LibraryFolderResults
          search={search}
          pending={pending}
          onOpen={(hit) => {
            search.setQuery("");
            folders.show(hit.id, hit.name);
          }}
          onLink={link}
        />
      ) : (
        <>
          {found === null && lookupError === null ? (
            <p className="foot-note" role="status">
              Looking in SharePoint…
            </p>
          ) : null}
          {lookupError ? (
            <p className="form-error" role="alert">
              {lookupError}
            </p>
          ) : null}
          {found ? <SuggestedFolders found={found} pending={pending} onLink={link} onCreate={() => run(() => createSharePointFolderAction(companyId))} /> : null}
          {/* Shown once the suggestions have answered, so only one "Looking in SharePoint…" line shows at a time. */}
          {noClientsFolder || (found === null && lookupError === null) ? null : (
            <LibraryFolderBrowser
              folders={folders}
              pending={pending}
              primaryCreate={found?.suggestedExists ?? false}
              onLink={link}
              onCreate={(parentId, name) => run(() => createSharePointLibraryFolderAction(companyId, parentId, name))}
            />
          )}
        </>
      )}
    </div>
  );
}
