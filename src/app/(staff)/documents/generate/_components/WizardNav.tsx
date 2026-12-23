"use client";

import { useId, type ReactNode } from "react";
import { Button, ButtonLink, FloatingBar } from "@/components/ui";

export interface WizardNavProps {
  /** Missing on the first step, and while drafts are being made: there is nothing to go back to. */
  onBack?: () => void;
  /** Why the primary button is off; null when there is nothing to say. A reason turns the button off. */
  reason: string | null;
  /** A line for when there is no reason: what the primary button will do. */
  info?: string | null;
  /** The line stays on a phone too, where it is hidden otherwise. */
  keepInfo?: boolean;
  /** The quiet "Draft saved" note; null when there is nothing to say. */
  note: string | null;
  noteFailed?: boolean;
  /** The Discard draft button, once there is a draft. */
  discard?: ReactNode;
  saveExit?: { onClick: () => void; disabled: boolean; title?: string };
  /** Another way on, beside the primary button. */
  second?: { label: string; shortLabel: string; onClick: () => void; disabled?: boolean };
  primary: { label: string; shortLabel: string; onClick?: () => void; href?: string; disabled?: boolean };
}

// The batch's floating bar, the same place on every step: Back and why Next is off on the left; Discard draft, Save & Exit, another way on and
// the primary button on the right.
export function WizardNav({ onBack, reason, info = null, keepInfo = false, note, noteFailed = false, discard, saveExit, second, primary }: WizardNavProps) {
  const reasonId = useId();
  const words = (button: { label: string; shortLabel: string }) => (
    <>
      <span className="floatbar-long">{button.label}</span>
      <span className="floatbar-short">{button.shortLabel}</span>
    </>
  );
  const label = words(primary);
  return (
    <FloatingBar
      className={"gen-nav" + (second ? " has-second" : "") + (reason === null && info && !keepInfo ? " is-info" : "")}
      label="Batch steps controls"
      start={onBack ? <Button onClick={onBack}>Back</Button> : null}
      hint={reason ?? info}
      hintId={reasonId}
      status={
        note ? (
          <span className={noteFailed ? "form-error" : "foot-note"} role="status">
            {note}
          </span>
        ) : null
      }
      end={
        <>
          {discard}
          {saveExit ? (
            <Button onClick={saveExit.onClick} disabled={saveExit.disabled} title={saveExit.title}>
              Save &amp; Exit
            </Button>
          ) : null}
          {second ? (
            <Button onClick={second.onClick} disabled={second.disabled} aria-label={second.label}>
              {words(second)}
            </Button>
          ) : null}
          {primary.href ? (
            <ButtonLink href={primary.href} variant="primary" aria-label={primary.label}>
              {label}
            </ButtonLink>
          ) : (
            <Button
              variant="primary"
              onClick={primary.onClick}
              disabled={primary.disabled || reason !== null}
              aria-label={primary.label}
              aria-describedby={reason ? reasonId : undefined}
            >
              {label}
            </Button>
          )}
        </>
      }
    />
  );
}
