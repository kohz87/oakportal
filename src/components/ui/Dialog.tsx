"use client";

import { useRef, type ReactNode } from "react";
import { useOverlay } from "./useOverlay";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  label?: string;
  children: ReactNode;
}

export function Dialog({ open, onClose, label, children }: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useOverlay(open, panelRef, onClose);
  if (!open) return null;
  return (
    <div
      className="overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-label={label} ref={panelRef} tabIndex={-1}>
        {children}
      </div>
    </div>
  );
}
