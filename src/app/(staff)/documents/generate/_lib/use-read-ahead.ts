"use client";

import { useEffect } from "react";
import type { SetupDocuments } from "./use-setup-documents";

// How long the page has to rest before the next company is read.
const REST_MS = 250;

// Reads the documents of the companies nobody opened yet, one company at a time while nothing else is read, so that the page can say how every document stands. What could not be read is not tried again by
// itself. first: the company on the screen, which the page reads itself.
export function useReadAhead({ documents, companyIds, first, active }: { documents: SetupDocuments; companyIds: readonly string[]; first: string | null; active: boolean }): void {
  useEffect(() => {
    if (!active || documents.loading !== null) return;
    const timer = setTimeout(() => {
      const next = companyIds.find((id) => id !== first && documents.needsReading(id));
      if (next !== undefined) void documents.read(next, true);
    }, REST_MS);
    return () => clearTimeout(timer);
  });
}
