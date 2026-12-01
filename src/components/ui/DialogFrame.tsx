"use client";

import type { ReactNode, RefObject } from "react";
import { DialogCloseButton } from "./DialogCloseButton";
import { OverlayPortal } from "./OverlayPortal";
import { useOverlay } from "./useOverlay";

export interface DialogFrameProps {
  open: boolean;
  /** Called by Escape, a click on the scrim and the X button. */
  onClose: () => void;
  label?: string;
  panelRef: RefObject<HTMLDivElement | null>;
  /** Show the X button at the top right. Confirmation dialogs leave it out; they have Cancel. */
  closeButton?: boolean;
  children: ReactNode;
}

// The bare dialog: the scrim, the panel, Escape and focus handling. Dialog adds the discard warning on top; ConfirmDialog uses it as it is.
export function DialogFrame({ open, onClose, label, panelRef, closeButton = false, children }: DialogFrameProps) {
  useOverlay(open, panelRef, onClose);
  if (!open) return null;
  return (
    <OverlayPortal>
      <div
        className="overlay"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div className="modal" role="dialog" aria-modal="true" aria-label={label} ref={panelRef} tabIndex={-1}>
          {closeButton ? <DialogCloseButton onClick={onClose} /> : null}
          {children}
        </div>
      </div>
    </OverlayPortal>
  );
}
