"use client";

import { useEffect, useState } from "react";
import { schedulePaletteSearch } from "./schedule-palette-search";
import type { SearchExtraItem } from "./types";

const DELAY_MS = 180;

/** Clients and people for the typed text, fetched after a short pause. An older answer never replaces a newer one. */
export function usePaletteSearch(
  query: string,
  search?: (query: string) => Promise<SearchExtraItem[]>,
): SearchExtraItem[] {
  const [found, setFound] = useState<{ query: string; items: SearchExtraItem[] }>({ query: "", items: [] });
  const text = query.trim();

  useEffect(() => {
    if (!search || text === "") return;
    return schedulePaletteSearch(text, search, DELAY_MS, (query, items) => setFound({ query, items }));
  }, [text, search]);

  return text !== "" && found.query === text ? found.items : [];
}
