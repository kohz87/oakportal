"use client";

import { useId, type ReactNode } from "react";
import { Button, FloatingBar } from "@/components/ui";
import type { IconName } from "@/components/ui/icons";

export interface WizardNavProps {
  /** Null on the first step: there is nothing to go back to. */
  back: number | null;
  primaryLabel: string;
  /** What the primary button shows on a phone, where there is less room. */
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
  /** The "Draft saved" note. */
  status?: ReactNode;
  /** The Discard draft button, once there is a draft. */
  discard?: ReactNode;
}

// The wizard's bar, the same place on every step: Back and why Next is off on the left; Discard draft, Save & Exit and Next on the right.
export function WizardNav({ back, primaryLabel, shortLabel, primaryIcon, reason, busy, working, onBack, onSaveExit, onPrimary, status, discard }: WizardNavProps) {
  const reasonId = useId();
  return (
    <FloatingBar
      className="esg-nav"
      label="Wizard steps"
      start={
        back === null ? null : (
          <Button onClick={onBack} disabled={busy}>
            Back
          </Button>
        )
      }
      hint={reason}
      hintId={reasonId}
      status={status}
      end={
        <>
          {discard}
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
            <span className="floatbar-long">{working ?? primaryLabel}</span>
            <span className="floatbar-short">{working ?? shortLabel}</span>
          </Button>
        </>
      }
    />
  );
}
