"use client";

import { ConfirmDialog } from "./ConfirmDialog";

// The one "you typed something" question, asked when a dialog or panel is closed by Escape, the X or a click outside.
export function DiscardChangesDialog({ open, onKeep, onDiscard }: { open: boolean; onKeep: () => void; onDiscard: () => void }) {
  return (
    <ConfirmDialog open={open} title="Discard what you typed?" confirmLabel="Discard" cancelLabel="Keep editing" danger onConfirm={onDiscard} onCancel={onKeep}>
      <p>Nothing has been saved yet. If you close this now, what you typed is lost.</p>
    </ConfirmDialog>
  );
}
