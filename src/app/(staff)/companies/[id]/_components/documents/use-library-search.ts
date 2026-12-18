"use client";

import { useEffect, useState } from "react";
import { PICKER_PAGE_SIZE } from "@/lib/paging/picker-page-size";
import { slicePage } from "@/lib/paging/slice-page";
import type { LibraryHit } from "@/server/sharepoint/library-folder-types";
import { searchSharePointLibraryAction } from "../../actions/search-sharepoint-library-action";

export type LibrarySearchStatus = "idle" | "loading" | "done" | "failed";

export interface LibrarySearch {
  query: string;
  setQuery(value: string): void;
  /** True once the typed text has two letters or more; only then is anything searched. */
  active: boolean;
  status: LibrarySearchStatus;
  hits: LibraryHit[];
  total: number;
  page: number;
  pageSize: number;
  truncated: boolean;
  problem: string;
  setPage(page: number): void;
}

const WAIT_MS = 300;
const FAILED_TEXT = "SharePoint could not be searched. Try again.";

type Result = { status: LibrarySearchStatus; hits: LibraryHit[]; truncated: boolean; problem: string };

const NONE: Result = { status: "idle", hits: [], truncated: false, problem: "" };

// Searches the folders of the company's clients folder by name, as the person types. Typed text waits 300 ms and the last results stay until the
// next arrive; an answer that arrives after the text changed is ignored. One search brings every match, kept for as long as that text is, so a page
// change asks SharePoint nothing. A new text starts at page 1.
export function useLibrarySearch(companyId: string): LibrarySearch {
  const [query, setQueryText] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Result>(NONE);
  const term = query.trim();
  const active = term.length >= 2;
  useEffect(() => {
    if (!active) {
      setResult(NONE);
      return;
    }
    let live = true;
    setResult((previous) => ({ ...previous, status: "loading", problem: "" }));
    const timer = setTimeout(() => {
      searchSharePointLibraryAction(companyId, term)
        .then((answer) => {
          if (!live) return;
          if (answer.ok) setResult({ status: "done", hits: answer.search.hits, truncated: answer.search.truncated, problem: "" });
          else setResult({ ...NONE, status: "failed", problem: answer.error });
        })
        .catch(() => {
          if (live) setResult({ ...NONE, status: "failed", problem: FAILED_TEXT });
        });
    }, WAIT_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [active, term, companyId]);
  const shown = slicePage(active ? result.hits : [], page, PICKER_PAGE_SIZE);
  return {
    query,
    setQuery: (value) => {
      setQueryText(value);
      setPage(1);
    },
    active,
    status: active ? result.status : "idle",
    hits: shown.rows,
    total: shown.total,
    page: shown.page,
    pageSize: shown.pageSize,
    truncated: active && result.truncated,
    problem: active ? result.problem : "",
    setPage,
  };
}
