"use client";

import { useEffect, useRef } from "react";

// Keeps the address of the page true: it names the draft from its first save on, so that a refresh goes on with it. opened: the draft the page was opened with.
export function useDraftAddress(draftId: string | null, opened: string | null, onDraft: ((id: string | null) => void) | undefined): void {
  const told = useRef(onDraft);
  useEffect(() => {
    told.current = onDraft;
  });
  useEffect(() => {
    if (draftId === null) return;
    told.current?.(draftId);
    if (draftId !== opened) window.history.replaceState(null, "", "/documents/generate?draft=" + encodeURIComponent(draftId));
  }, [draftId, opened]);
}
