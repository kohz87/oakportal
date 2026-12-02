"use client";

import { useContext, useRef, useState, useTransition, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button, ConfirmDialog, Field, TextArea, type ButtonProps, type IconName } from "@/components/ui";
import { ToastContext } from "@/components/ui/ToastContext";
import type { ActionResult, ActionState } from "./action-result";
import { runConfirmedAction } from "./run-confirmed-action";

export interface ConfirmActionButtonProps {
  label: string;
  action: (state: ActionState, formData: FormData) => Promise<ActionResult>;
  fields: Record<string, string>;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  icon?: IconName;
  /** The dialog's title. */
  title: string;
  /** The dialog's confirm button; the button's own label by default. */
  confirmLabel?: string;
  /** The Cancel button's wording, when "Cancel" would be confusing (for example "Keep task"). */
  cancelLabel?: string;
  /** The confirm button is red. */
  danger?: boolean;
  /** What will happen, in plain words. */
  children: ReactNode;
  /** When given, the dialog asks for a reason (required) and sends it as the "reason" field. */
  reasonLabel?: string;
  /** Why the button cannot be used right now; it then does nothing and shows this under it. */
  blockedReason?: string;
  /** A toast shown once the action has worked ("Entry removed"). */
  doneMessage?: string;
  /** Set inside the task More menu: the menu closes when the button is used, and the dialog is shown outside the menu so it (and Escape) work on their own. */
  inMoreMenu?: boolean;
}

// A button that asks first. It runs a server action with fixed fields (plus the reason, when one is asked for) only after the person confirms.
export function ConfirmActionButton({
  label,
  action,
  fields,
  variant,
  size,
  icon,
  title,
  confirmLabel,
  cancelLabel,
  danger = false,
  children,
  reasonLabel,
  blockedReason,
  doneMessage,
  inMoreMenu = false,
}: ConfirmActionButtonProps) {
  const [open, setOpen] = useState(false);
  // Where the dialog is drawn when the button sits in a More menu: the menu's parent, which stays inside the drawer (its focus trap and Escape handling are scoped to the drawer).
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);
  // Optional, so a button drawn outside the toast provider (a test) still works; it just shows no toast.
  const toast = useContext(ToastContext)?.toast;

  function confirm() {
    const formData = new FormData();
    for (const [name, value] of Object.entries(fields)) formData.set(name, value);
    if (reasonLabel) formData.set("reason", reason.trim());
    setError(null);
    startTransition(async () => {
      const failure = await runConfirmedAction(action, formData, doneMessage, toast);
      if (failure !== null) {
        setError(failure);
        return;
      }
      setOpen(false);
      setReason("");
    });
  }

  const dialog = (
    <ConfirmDialog
      open={open}
      title={title}
      confirmLabel={confirmLabel ?? label}
      cancelLabel={cancelLabel}
      danger={danger}
      pending={pending}
      error={error}
      confirmDisabled={reasonLabel !== undefined && reason.trim() === ""}
      onConfirm={confirm}
      onCancel={() => setOpen(false)}
    >
      {children}
      {reasonLabel ? (
        <Field label={reasonLabel}>
          <TextArea name="reason" rows={3} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} required />
        </Field>
      ) : null}
    </ConfirmDialog>
  );
  return (
    <div ref={rootRef}>
      <Button
        variant={variant}
        size={size}
        icon={icon}
        reason={blockedReason}
        onClick={() => {
          // Closing the menu first leaves Escape to the dialog; the dialog itself is drawn outside the menu, which hides its contents when closed.
          const menu = inMoreMenu ? rootRef.current?.closest("details") : null;
          if (menu) {
            menu.removeAttribute("open");
            menu.querySelector("summary")?.focus();
          }
          setHost(menu?.parentElement ?? null);
          setOpen(true);
        }}
      >
        {label}
      </Button>
      {host ? (open ? createPortal(dialog, host) : null) : dialog}
    </div>
  );
}
