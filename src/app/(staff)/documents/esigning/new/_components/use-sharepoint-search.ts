"use client";

import { useEffect, useState } from "react";
import { PICKER_PAGE_SIZE } from "@/lib/paging/picker-page-size";
import { slicePage } from "@/lib/paging/slice-page";
import type { PickerHit } from "@/server/sharepoint/picker/search-picker-folder";
import { pageForKey } from "../_lib/page-for-key";
import { searchSharePointFolderAction } from "../actions/search-sharepoint-folder-action";

export type SharePointSearchStatus = "idle" | "loading" | "done" | "failed";

export interface SharePointSearch {
  query: string;
  setQuery(value: string): void;
  /** True once the typed text has two letters or more; only then is anything searched. */
  active: boolean;
  status: SharePointSearchStatus;
  hits: PickerHit[];
  truncated: boolean;
  problem: string;
  total: number;
  page: number;
  pageSize: number;
  setPage(page: number): void;
}

const WAIT_MS = 300;
const FAILED_TEXT = "SharePoint could not be searched. Try again.";

type Result = { status: SharePointSearchStatus; hits: PickerHit[]; truncated: boolean; problem: string };

const NONE: Result = { status: "idle", hits: [], truncated: false, problem: "" };

// Searches SharePoint for PDFs in a folder and below it, as the person types. Typed text waits 300 ms and the last results stay until the next
// arrive; an answer that arrives after the text changed is ignored. One search brings every match, kept for as long as that text and folder are, so
// a page change asks SharePoint nothing. A new text or folder starts at page 1.
export function useSharePointSearch(envelopeId: string | null, companyId: string | null, folderItemId: string | undefined): SharePointSearch {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<Result>(NONE);
  const term = query.trim();
  const active = term.length >= 2;
  const key = (folderItemId ?? "") + "|" + term;
  const [held, setHeld] = useState<{ key: string; page: number }>({ key, page: 1 });
  const page = pageForKey(held, key);
  if (held.key !== key) setHeld({ key, page: 1 });
  useEffect(() => {
    if (!active) {
      setResult(NONE);
      return;
    }
    let cancelled = false;
    setResult((previous) => ({ ...previous, status: "loading", problem: "" }));
    const timer = setTimeout(() => {
      searchSharePointFolderAction(envelopeId, companyId, folderItemId, term)
        .then((answer) => {
          if (cancelled) return;
          if (!answer.ok) return setResult({ ...NONE, status: "failed", problem: answer.error });
          setResult({ status: "done", hits: answer.search.hits, truncated: answer.search.truncated, problem: "" });
        })
        .catch(() => {
          if (!cancelled) setResult({ ...NONE, status: "failed", problem: FAILED_TEXT });
        });
    }, WAIT_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [active, term, envelopeId, companyId, folderItemId]);
  const shown = slicePage(active ? result.hits : [], page, PICKER_PAGE_SIZE);
  return {
    query,
    setQuery,
    active,
    status: active ? result.status : "idle",
    hits: shown.rows,
    truncated: active && result.truncated,
    problem: active ? result.problem : "",
    total: shown.total,
    page: shown.page,
    pageSize: shown.pageSize,
    setPage: (next) => setHeld({ key, page: next }),
  };
}
