"use client";

import { useId } from "react";
import { Button } from "@/components/ui";
import type { IconName } from "@/components/ui/icons";

export interface WizardNavProps {
  /** Null on the first step: there is nothing to go back to. */
  back: number | null;
  primaryLabel: string;
  /** What the primary button shows on a phone, so the bar stays one row. */
  shortLabel: string;
  primaryIcon?: IconName;
  /** Why the primary button is off; null when it is on. */
  reason: string | null;
  busy: boolean;
  /** What the primary button says while its own work runs, such as sending. */
  working?: string;
  onBack: () => void;
  onSaveExit: () => void;
  onPrimary: () => void;
}

// The one button bar of the wizard, the same place on every step: Back on the left, Save & Exit and the primary button on the right.
export function WizardNav({ back, primaryLabel, shortLabel, primaryIcon, reason, busy, working, onBack, onSaveExit, onPrimary }: WizardNavProps) {
  const reasonId = useId();
  return (
    <nav className="esg-nav" aria-label="Wizard steps">
      {reason ? (
        // A line of its own above the buttons, so they stay where they are.
        <span id={reasonId} className="esg-nav-reason" title={reason}>
          {reason}
        </span>
      ) : null}
      {back === null ? null : (
        <Button onClick={onBack} disabled={busy}>
          Back
        </Button>
      )}
      <span className="esg-nav-end">
        <Button onClick={onSaveExit} disabled={busy}>
          Save &amp; Exit
        </Button>
        <Button
          variant="primary"
          icon={primaryIcon}
          onClick={onPrimary}
          disabled={busy || reason !== null}
          aria-label={working ?? primaryLabel}
          aria-busy={working ? true : undefined}
          aria-describedby={reason ? reasonId : undefined}
        >
          <span className="esg-nav-long">{working ?? primaryLabel}</span>
          <span className="esg-nav-short">{working ?? shortLabel}</span>
        </Button>
      </span>
    </nav>
  );
}
