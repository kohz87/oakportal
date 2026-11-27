"use client";

import { useEffect, useState } from "react";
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
    let current = true;
    const timer = setTimeout(() => {
      search(text)
        .then((items) => {
          if (current) setFound({ query: text, items });
        })
        .catch(() => {
          if (current) setFound({ query: text, items: [] });
        });
    }, DELAY_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [text, search]);

  return text !== "" && found.query === text ? found.items : [];
}
