"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cameByBack } from "@/lib/surface/back-trail/came-by-back";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { Pager } from "./Pager";
import { pagedState, type PagedState } from "./paged-state";
import { readPagedMemory } from "./read-paged-memory";
import { writeTabMemory } from "./write-tab-memory";

/**
 * Paging for a list table that holds all its rows in the browser (a client component): pass the rows already filtered and sorted, and
 * get back the rows of the current page and the pager to put under the table (nothing while one page holds everything). resetKey is
 * anything that must send the list back to page 1 when it changes: the search text, a filter, the sort.
 */
export function usePagedRows<T>(
  rows: readonly T[],
  noun: [string, string],
  resetKey: string,
  pageSize = 50,
  /** True when rows were left out before they got here: the total reads "700+". */
  more = false,
  /** From useTabKey, for a list whose rows open a page of their own: the page number is then kept for Back. */
  memoryKey?: string,
): { rows: T[]; pager: ReactNode } {
  const [stored, setState] = useState<PagedState>({ page: 1, resetKey });
  const state = pagedState(stored, resetKey);
  // Written only on a change by the person, so mounting never overwrites what is about to be read.
  const keep = (next: PagedState) => {
    setState(next);
    if (memoryKey) writeTabMemory(memoryKey, JSON.stringify(next));
  };
  if (state !== stored) keep(state);
  // Only Back brings the page number back; opened any other way the list starts at page 1, and the old number is
  // dropped so that a later Back cannot find it. A page of another search or filter is dropped by pagedState above.
  useEffect(() => {
    if (!memoryKey) return;
    if (!cameByBack(memoryKey)) return writeTabMemory(memoryKey, "");
    const saved = readPagedMemory(memoryKey);
    if (saved) setState(saved);
  }, [memoryKey]);
  const requested = state.page;
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(requested, pageCount);
  return {
    rows: paginateRows(rows, page, pageSize),
    pager: <Pager page={page} pageSize={pageSize} total={rows.length} baseHref="" noun={noun} more={more} onPage={(next) => keep({ page: next, resetKey })} />,
  };
}
