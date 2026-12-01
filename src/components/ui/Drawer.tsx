"use client";

import { useRef, type ReactNode } from "react";
import { DialogCloseButton } from "./DialogCloseButton";
import { DiscardChangesDialog } from "./DiscardChangesDialog";
import { useDiscardGuard } from "./use-discard-guard";
import { OverlayPortal } from "./OverlayPortal";
import { useOverlay } from "./useOverlay";

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  label?: string;
  /** Leave out the X button (a drawer that already shows its own Close control). */
  hideClose?: boolean;
  children: ReactNode;
}

// The side panel. Like Dialog it has an X, and it asks before Escape, the X or a click outside throws away what was typed.
export function Drawer({ open, onClose, label, hideClose = false, children }: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const guard = useDiscardGuard(panelRef, open, onClose, true);
  useOverlay(open, panelRef, guard.requestClose);
  if (!open) return null;
  return (
    <OverlayPortal>
      <div className="overlay overlay-soft" onClick={guard.requestClose} />
      <div className="drawer" role="dialog" aria-modal="true" aria-label={label} ref={panelRef} tabIndex={-1}>
        {hideClose ? null : (
          <div className="drawer-x">
            <DialogCloseButton onClick={guard.requestClose} />
          </div>
        )}
        {children}
      </div>
      <DiscardChangesDialog open={guard.asking} onKeep={guard.keepEditing} onDiscard={guard.discard} />
    </OverlayPortal>
  );
}
