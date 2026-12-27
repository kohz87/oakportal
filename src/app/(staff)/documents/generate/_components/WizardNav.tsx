"use client";

import { useId, type ReactNode } from "react";
import { Button, FloatingBar } from "@/components/ui";
import { cx } from "@/components/ui/cx";

export interface WizardNavProps {
  /** Missing on the first step, and while everything is checked. */
  onBack?: () => void;
  /** Why the primary button is off; null when there is nothing to say. A reason turns the button off. */
  reason: string | null;
  /** What keeps the documents from being made, on a row of its own (WizardStop). blocks: it turns the button off. */
  stop?: { said: ReactNode; blocks: boolean } | null;
  /** A line for when there is no reason: what the primary button will do. */
  info?: string | null;
  /** The quiet "Draft saved" note; null when there is nothing to say. */
  note: string | null;
  noteFailed?: boolean;
  /** The Discard draft button, once there is a draft. */
  discard?: ReactNode;
  saveExit?: { onClick: () => void; disabled: boolean; title?: string };
  primary: { label: string; shortLabel: string; onClick?: () => void; disabled?: boolean };
}

// The batch's floating bar, the same place on every step: Back and why Next is off on the left; Discard draft, Save & Exit and
// the primary button on the right.
export function WizardNav({ onBack, reason, stop = null, info = null, note, noteFailed = false, discard, saveExit, primary }: WizardNavProps) {
  const reasonId = useId();
  const stopId = useId();
  return (
    <FloatingBar
      className={cx("gen-nav", reason && "is-held")}
      label="Batch steps controls"
      notice={stop?.said}
      noticeId={stopId}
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
          <Button
            variant="primary"
            onClick={primary.onClick}
            disabled={primary.disabled || reason !== null || stop?.blocks === true}
            aria-label={primary.label}
            aria-describedby={reason ? reasonId : stop ? stopId : undefined}
          >
            <span className="floatbar-long">{primary.label}</span>
            <span className="floatbar-short">{primary.shortLabel}</span>
          </Button>
        </>
      }
    />
  );
}
