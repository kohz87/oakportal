"use client";

import { useRef, type ReactNode } from "react";
import { useOverlay } from "./useOverlay";

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  label?: string;
  children: ReactNode;
}

export function Drawer({ open, onClose, label, children }: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useOverlay(open, panelRef, onClose);
  if (!open) return null;
  return (
    <>
      <div className="overlay overlay-soft" onClick={onClose} />
      <div className="drawer" role="dialog" aria-modal="true" aria-label={label} ref={panelRef} tabIndex={-1}>
        {children}
      </div>
    </>
  );
}
