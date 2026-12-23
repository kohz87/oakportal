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
  /** The quiet "Draft saved" note; null when there is nothing to say. */
  note: string | null;
  noteFailed?: boolean;
  /** The Discard draft button, once there is a draft. */
  discard?: ReactNode;
  saveExit?: { onClick: () => void; disabled: boolean; title?: string };
  primary: { label: string; shortLabel: string; onClick?: () => void; href?: string; disabled?: boolean };
}

// The batch's floating bar, the same place on every step: Back and why Next is off on the left; Discard draft, Save & Exit and the
// primary button on the right.
export function WizardNav({ onBack, reason, info = null, note, noteFailed = false, discard, saveExit, primary }: WizardNavProps) {
  const reasonId = useId();
  const label = (
    <>
      <span className="floatbar-long">{primary.label}</span>
      <span className="floatbar-short">{primary.shortLabel}</span>
    </>
  );
  return (
    <FloatingBar
      className={reason === null && info ? "gen-nav is-info" : "gen-nav"}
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
