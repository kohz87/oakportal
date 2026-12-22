"use client";

import { useRef, type ReactNode } from "react";
import { DiscardChangesDialog } from "./DiscardChangesDialog";
import { useDiscardGuard } from "./use-discard-guard";
import { DrawerCloseContext } from "./drawer-close-context";
import { OverlayPortal } from "./OverlayPortal";
import { useOverlay } from "./useOverlay";

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  label?: string;
  children: ReactNode;
}

// The side panel. Its X is in the header row its content starts with (DrawerHead). Like Dialog it asks before Escape, the X or a click outside throws away what was typed.
export function Drawer({ open, onClose, label, children }: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const guard = useDiscardGuard(panelRef, open, onClose, true);
  useOverlay(open, panelRef, guard.requestClose);
  if (!open) return null;
  return (
    <OverlayPortal>
      <div className="overlay overlay-soft" onClick={guard.requestClose} />
      <div className="drawer" role="dialog" aria-modal="true" aria-label={label} ref={panelRef} tabIndex={-1}>
        <DrawerCloseContext.Provider value={guard.requestClose}>{children}</DrawerCloseContext.Provider>
      </div>
      <DiscardChangesDialog open={guard.asking} onKeep={guard.keepEditing} onDiscard={guard.discard} />
    </OverlayPortal>
  );
}
