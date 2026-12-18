"use client";

import { useEffect, useRef, useState } from "react";
import { PICKER_PAGE_SIZE } from "@/lib/paging/picker-page-size";
import type { PickerDocument } from "../_lib/picker-types";
import { pageForKey } from "../_lib/page-for-key";
import { listPickerDocumentsAction } from "../actions/list-picker-documents-action";

export type PickerDocumentsStatus = "loading" | "done" | "failed";

export interface PickerDocuments {
  status: PickerDocumentsStatus;
  rows: PickerDocument[];
  total: number;
  page: number;
  pageSize: number;
  problem: string;
  /** The search the rows on screen answer; while another is on its way it differs from what is typed. */
  answeredQuery: string;
  setPage(page: number): void;
  retry(): void;
}

const WAIT_MS = 300;
const FAILED_TEXT = "Documents could not be loaded. Try again.";

// The vault or generated documents for the step 1 picker, one page at a time, searched on the server. Typed text waits 300 ms; a new text, source
// or company starts at page 1; an answer that arrives after the list changed is ignored, and the rows on screen stay until the next page arrives.
export function usePickerDocuments(source: "VAULT" | "GENERATED", companyId: string | null, query: string): PickerDocuments {
  const term = query.trim();
  const key = source + "|" + (companyId ?? "") + "|" + term;
  const [held, setHeld] = useState<{ key: string; page: number }>({ key, page: 1 });
  const [answer, setAnswer] = useState({ status: "loading" as PickerDocumentsStatus, rows: [] as PickerDocument[], total: 0, page: 1, problem: "", term: "" });
  const [retries, setRetries] = useState(0);
  // The text the last search was made for: a change to a new non-empty text waits, while a page change or the first load does not.
  const searched = useRef(term);
  const page = pageForKey(held, key);
  // A new text starts at page 1, and clearing it does not bring an old page back.
  if (held.key !== key) setHeld({ key, page: 1 });
  useEffect(() => {
    let live = true;
    const waits = searched.current !== term && term !== "";
    setAnswer((previous) => ({ ...previous, status: "loading", problem: "" }));
    const timer = setTimeout(() => {
      searched.current = term;
      listPickerDocumentsAction({ source, companyId, query: term, page })
        .then((result) => {
          if (!live) return;
          if (result.ok) {
            const { rows, total, page: shown } = result.documents;
            setAnswer({ status: "done", rows, total, page: shown, problem: "", term });
          } else setAnswer((previous) => ({ ...previous, status: "failed", problem: result.error }));
        })
        .catch(() => {
          if (live) setAnswer((previous) => ({ ...previous, status: "failed", problem: FAILED_TEXT }));
        });
    }, waits ? WAIT_MS : 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [source, companyId, term, page, retries]);
  return {
    status: answer.status,
    rows: answer.rows,
    total: answer.total,
    page: answer.page,
    pageSize: PICKER_PAGE_SIZE,
    problem: answer.problem,
    answeredQuery: answer.term,
    setPage: (next) => setHeld({ key, page: next }),
    retry: () => setRetries((count) => count + 1),
  };
}
