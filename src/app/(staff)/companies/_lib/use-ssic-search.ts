"use client";

import { useEffect, useRef, useState } from "react";
import { searchSsicAction } from "../actions/search-ssic-action";

export interface SsicOption {
  code: string;
  description: string;
}

export interface SsicSearchState {
  options: SsicOption[];
  busy: boolean;
  failed: boolean;
}

const DEBOUNCE_MS = 200;

// Searches the SSIC list as the person types (200 ms after the last key). Only the latest search is shown, so a slow reply
// for an old query never overwrites a newer one. Searches only while the list is open.
export function useSsicSearch(query: string, open: boolean): SsicSearchState {
  const [state, setState] = useState<SsicSearchState>({ options: [], busy: false, failed: false });
  const latest = useRef(0);
  useEffect(() => {
    if (!open) return;
    const attempt = ++latest.current;
    setState((previous) => ({ ...previous, busy: true }));
    const timer = setTimeout(() => {
      searchSsicAction(query.trim())
        .then((options) => {
          if (attempt === latest.current) setState({ options, busy: false, failed: false });
        })
        .catch(() => {
          if (attempt === latest.current) setState({ options: [], busy: false, failed: true });
        });
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, open]);
  return state;
}
