"use client";

import { useEffect, useRef } from "react";
import { batchAddress } from "./batch-address";
import type { DocumentAt } from "./document-at";

// Keeps the address of the page true: it names the draft from its first save on, and the document on the screen (at), so that a refresh, Back and the way back from an agreement go on there.
export function useDraftAddress(draftId: string | null, at: DocumentAt | null, onDraft: ((id: string | null) => void) | undefined): void {
  const told = useRef(onDraft);
  useEffect(() => {
    told.current = onDraft;
  });
  const address = draftId === null ? null : batchAddress(draftId, at);
  useEffect(() => {
    if (draftId !== null) told.current?.(draftId);
  }, [draftId]);
  useEffect(() => {
    if (address !== null && address !== window.location.pathname + window.location.search) window.history.replaceState(null, "", address);
  }, [address]);
}
