"use client";

import { useEffect, useState } from "react";
import type { PickerHit } from "@/server/sharepoint/picker/search-picker-folder";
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
}

const WAIT_MS = 300;
const FAILED_TEXT = "SharePoint could not be searched. Try again.";

// Searches SharePoint for PDFs in a folder and below it, as the person types. The text waits 300 ms; an answer that arrives after the text changed is ignored.
export function useSharePointSearch(envelopeId: string | null, companyId: string | null, folderItemId: string | undefined): SharePointSearch {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<{ status: SharePointSearchStatus; hits: PickerHit[]; truncated: boolean; problem: string }>({
    status: "idle",
    hits: [],
    truncated: false,
    problem: "",
  });
  const term = query.trim();
  const active = term.length >= 2;
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    setResult((previous) => ({ ...previous, status: "loading", problem: "" }));
    const timer = setTimeout(() => {
      searchSharePointFolderAction(envelopeId, companyId, folderItemId, term)
        .then((answer) => {
          if (cancelled) return;
          if (answer.ok) setResult({ status: "done", hits: answer.search.hits, truncated: answer.search.truncated, problem: "" });
          else setResult({ status: "failed", hits: [], truncated: false, problem: answer.error });
        })
        .catch(() => {
          if (cancelled) return;
          setResult({ status: "failed", hits: [], truncated: false, problem: FAILED_TEXT });
        });
    }, WAIT_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [active, term, envelopeId, companyId, folderItemId]);
  return {
    query,
    setQuery,
    active,
    status: active ? result.status : "idle",
    hits: active ? result.hits : [],
    truncated: active && result.truncated,
    problem: active ? result.problem : "",
  };
}
