"use client";

import { Button } from "@/components/ui";
import type { SaveStatusValue } from "../_lib/create-save-queue";

const TEXT: Record<SaveStatusValue, string> = { idle: "", saving: "Saving…", saved: "Saved", failed: "Not saved.", reload: "Not saved." };

// The quiet save line in the page header. Announced politely; a button appears only when a save did not go through.
export function SaveStatus({ status, onRetry, onReload }: { status: SaveStatusValue; onRetry(): void; onReload(): void }) {
  return (
    <span className="sgn-save foot-note" role="status" aria-live="polite">
      {TEXT[status]}
      {status === "failed" || status === "reload" ? (
        <Button size="sm" onClick={status === "failed" ? onRetry : onReload}>
          {status === "failed" ? "Try again" : "Reload"}
        </Button>
      ) : null}
    </span>
  );
}
