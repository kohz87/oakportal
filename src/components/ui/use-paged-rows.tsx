"use client";

import { useState, type ReactNode } from "react";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { Pager } from "./Pager";
import { pagedState, type PagedState } from "./paged-state";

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
): { rows: T[]; pager: ReactNode } {
  const [stored, setState] = useState<PagedState>({ page: 1, resetKey });
  const state = pagedState(stored, resetKey);
  if (state !== stored) setState(state);
  const requested = state.page;
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(requested, pageCount);
  return {
    rows: paginateRows(rows, page, pageSize),
    pager: <Pager page={page} pageSize={pageSize} total={rows.length} baseHref="" noun={noun} more={more} onPage={(next) => setState({ page: next, resetKey })} />,
  };
}
