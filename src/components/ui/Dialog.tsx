"use client";

import { useRef, type ReactNode } from "react";
import { DialogFrame } from "./DialogFrame";
import { DiscardChangesDialog } from "./DiscardChangesDialog";
import { useDiscardGuard } from "./use-discard-guard";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  label?: string;
  /** Leave out the X button (a dialog that already has its own close control). */
  hideClose?: boolean;
  /** Never ask before closing, even when something was typed (a quick picker or search). */
  keepWhenTyped?: boolean;
  children: ReactNode;
}

// The one dialog. It has an X button, and when something was typed in a form inside it, Escape, the X and a click outside ask
// before throwing it away. Buttons inside the dialog that close it (Cancel, or a finished save) call onClose directly.
export function Dialog({ open, onClose, label, hideClose = false, keepWhenTyped = false, children }: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const guard = useDiscardGuard(panelRef, open, onClose, !keepWhenTyped);
  return (
    <>
      <DialogFrame open={open} onClose={guard.requestClose} label={label} panelRef={panelRef} closeButton={!hideClose}>
        {children}
      </DialogFrame>
      <DiscardChangesDialog open={guard.asking} onKeep={guard.keepEditing} onDiscard={guard.discard} />
    </>
  );
}
