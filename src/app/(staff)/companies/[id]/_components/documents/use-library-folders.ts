"use client";

import { useEffect, useRef, useState } from "react";
import type { FolderCrumb } from "@/lib/sharepoint/folder-crumb";
import type { LibraryListing } from "@/server/sharepoint/library-folder-types";
import { browseSharePointLibraryAction } from "../../actions/browse-sharepoint-library-action";

export type LibraryFoldersStatus = "loading" | "done" | "failed";

export interface LibraryFolders {
  status: LibraryFoldersStatus;
  /** The last folder listing read; it may be from an earlier folder while a new one loads or after a failure. */
  listing: LibraryListing | null;
  /** The path shown: updated at once when a folder is opened or a crumb chosen, so it stays usable if the read fails. */
  trail: FolderCrumb[];
  problem: string;
  open(id: string, name: string): void;
  jump(id: string): void;
  /** Opens a folder found by name, which may be anywhere inside the clients folder. */
  show(id: string, name: string): void;
  setPage(page: number): void;
  retry(): void;
}

const FAILED_TEXT = "SharePoint could not be reached. Try again.";
const START = { folderId: undefined as string | undefined, page: 1, trail: [] as FolderCrumb[] };

// The folders the company's SharePoint dialog is browsing: which folder and page, and the path to it. The first folder is the clients folder (or the
// parent of the linked one). A change of folder starts at page 1. An answer that arrives after the folder changed is ignored.
export function useLibraryFolders(companyId: string): LibraryFolders {
  const [view, setView] = useState<{ folderId: string | undefined; page: number; trail: FolderCrumb[] }>(START);
  const [answer, setAnswer] = useState<{ status: LibraryFoldersStatus; listing: LibraryListing | null; problem: string }>({ status: "loading", listing: null, problem: "" });
  const [retries, setRetries] = useState(0);
  // The folder whose path has been read; another page of it is asked for without the path.
  const pathRead = useRef<string | null>(null);
  useEffect(() => {
    let live = true;
    setAnswer((previous) => ({ ...previous, status: "loading", problem: "" }));
    const at = view.folderId ?? "";
    browseSharePointLibraryAction(companyId, view.folderId, view.page, pathRead.current !== at)
      .then((result) => {
        if (!live) return;
        if (result.ok) {
          setAnswer({ status: "done", listing: result.listing, problem: "" });
          const { trail } = result.listing;
          if (trail.length > 0) {
            pathRead.current = at;
            setView((previous) => (previous.folderId === view.folderId ? { ...previous, trail } : previous));
          }
        } else setAnswer((previous) => ({ ...previous, status: "failed", problem: result.error }));
      })
      .catch(() => {
        if (live) setAnswer((previous) => ({ ...previous, status: "failed", problem: FAILED_TEXT }));
      });
    return () => {
      live = false;
    };
  }, [companyId, view.folderId, view.page, retries]);
  return {
    status: answer.status,
    listing: answer.listing,
    trail: view.trail,
    problem: answer.problem,
    open: (id, name) => setView({ folderId: id, page: 1, trail: [...view.trail, { id, name }] }),
    jump: (id) => {
      const at = view.trail.findIndex((crumb) => crumb.id === id);
      if (at >= 0) setView({ folderId: id, page: 1, trail: view.trail.slice(0, at + 1) });
    },
    // The folders between are not known until the answer, so only those down to the clients folder are kept (every hit is inside it) and the
    // folder's own name; a failed read then never shows another folder's path. The path is read again, even if it was read before.
    show: (id, name) => {
      pathRead.current = null;
      const clients = view.trail.findIndex((crumb) => !crumb.plain);
      setView({ folderId: id, page: 1, trail: [...view.trail.slice(0, clients + 1), { id, name }] });
    },
    setPage: (page) => setView((previous) => ({ ...previous, page })),
    // With no listing yet, a retry starts again from the first folder; otherwise the same folder and page are read again.
    retry: () => {
      if (answer.listing === null) {
        pathRead.current = null;
        setView(START);
      }
      setRetries((count) => count + 1);
    },
  };
}
