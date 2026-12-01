"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { Button, ConfirmDialog, Field, TextArea, type ButtonProps, type IconName } from "@/components/ui";
import type { ActionResult, ActionState } from "./action-result";

export interface ConfirmActionButtonProps {
  label: string;
  action: (state: ActionState, formData: FormData) => Promise<ActionResult>;
  fields: Record<string, string>;
  variant?: ButtonProps["variant"];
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
  /** Set inside the task More menu, so the menu stays open while the dialog is shown and closes once the action is done. */
  inMoreMenu?: boolean;
}

// A button that asks first. It runs a server action with fixed fields (plus the reason, when one is asked for) only after the person confirms.
export function ConfirmActionButton({
  label,
  action,
  fields,
  variant,
  icon,
  title,
  confirmLabel,
  cancelLabel,
  danger = false,
  children,
  reasonLabel,
  blockedReason,
  inMoreMenu = false,
}: ConfirmActionButtonProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);

  function confirm() {
    const formData = new FormData();
    for (const [name, value] of Object.entries(fields)) formData.set(name, value);
    if (reasonLabel) formData.set("reason", reason.trim());
    setError(null);
    startTransition(async () => {
      const result = await action(null, formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOpen(false);
      setReason("");
      if (inMoreMenu) rootRef.current?.closest("details")?.removeAttribute("open");
    });
  }

  return (
    <div ref={rootRef} {...(inMoreMenu ? { "data-keep-open": "" } : {})}>
      <Button variant={variant} icon={icon} reason={blockedReason} onClick={() => setOpen(true)}>
        {label}
      </Button>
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
    </div>
  );
}
