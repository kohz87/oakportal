"use client";

import { useEffect } from "react";
import { revealNewRow } from "@/components/ui/reveal-new-row";

// After a save that added a row, scrolls to it. The action returns the new row's id ({ ok: true, id }); the list's rows
// carry it as data-row-id (DataTable does this from its rowKey). The search belongs to the page, not the form: a dialog
// closes (and its form goes away) the moment the save works, and the search must carry on.
export function useRevealNewRow(state: { ok?: boolean; id?: string } | null | undefined): void {
  useEffect(() => {
    if (!state?.ok || !state.id) return;
    const id = state.id;
    // Closing a dialog gives focus back to its button, which can scroll the page; wait for that before moving to the row.
    window.setTimeout(() => revealNewRow(id), 150);
  }, [state]);
}
