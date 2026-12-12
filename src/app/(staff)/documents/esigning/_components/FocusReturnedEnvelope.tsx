"use client";

import { useEffect } from "react";
import { returnedRowId } from "../_lib/returned-row-id";

// After returning from an envelope, focus moves to the row that was opened, so keyboard users land where they left off.
// The id comes from the hash and is limited to letters, digits, "_" and "-", so it is safe in the selector.
export function FocusReturnedEnvelope() {
  useEffect(() => {
    const id = returnedRowId(window.location.hash);
    if (!id) return;
    const target = document.querySelector<HTMLElement>(`[data-row-id="${id}"] a.row-link, [data-row-id="${id}"] a.esg-card-title`);
    target?.focus();
  }, []);
  return null;
}
