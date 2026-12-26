"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { clearWizardSessions } from "./clear-wizard-sessions";

// Keeps the address of the page true: it names the draft from its first save on, so that a refresh goes on with it, and one that names a draft that is not there any more leads to
// what became of it (goneHref). opened: the draft the page was opened with.
export function useDraftAddress(draftId: string | null, opened: string | null, goneHref: string | undefined, onDraft: ((id: string | null) => void) | undefined): void {
  const router = useRouter();
  const told = useRef(onDraft);
  useEffect(() => {
    told.current = onDraft;
  });
  useEffect(() => {
    if (draftId === null) return;
    told.current?.(draftId);
    if (draftId !== opened) window.history.replaceState(null, "", "/documents/generate?draft=" + encodeURIComponent(draftId));
  }, [draftId, opened]);
  useEffect(() => {
    clearWizardSessions();
    if (goneHref) router.replace(goneHref);
    // Once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
