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
  const panelRef = useRef<HTMLElement>(null);
  useOverlay(open, panelRef, onClose);
  if (!open) return null;
  return (
    <>
      <div className="overlay" style={{ background: "rgba(10,20,15,.3)" }} onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={label} ref={panelRef} tabIndex={-1}>
        {children}
      </aside>
    </>
  );
}
