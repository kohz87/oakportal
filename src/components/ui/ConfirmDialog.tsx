"use client";

import { useRef, type ReactNode } from "react";
import { Button } from "./Button";
import { DialogFrame } from "./DialogFrame";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  /** What will happen, in plain words (and any fields the confirmation needs, such as a reason). */
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** The confirm button looks dangerous (red) for actions that are hard to undo. */
  danger?: boolean;
  pending?: boolean;
  /** Shown under the text when the action failed. */
  error?: string | null;
  /** Keeps the confirm button off until the person has chosen or typed what is needed. */
  confirmDisabled?: boolean;
  /** Leaves the confirm button out when there is nothing to confirm; give cancelLabel "Close" then. */
  confirmHidden?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

// The one confirmation dialog: a title, what will happen, Cancel and the confirm button. Escape, the scrim and Cancel all leave things as they were.
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = "Cancel",
  danger = false,
  pending = false,
  error = null,
  confirmDisabled = false,
  confirmHidden = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  return (
    <DialogFrame open={open} onClose={onCancel} label={title} panelRef={panelRef}>
      <h2>{title}</h2>
      {children}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="acts end">
        <Button onClick={onCancel} disabled={pending}>
          {cancelLabel}
        </Button>
        {confirmHidden ? null : (
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} disabled={pending || confirmDisabled}>
            {confirmLabel}
          </Button>
        )}
      </div>
    </DialogFrame>
  );
}
