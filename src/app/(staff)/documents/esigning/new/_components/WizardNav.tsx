"use client";

import { Button } from "@/components/ui";

export interface WizardNavProps {
  onBack?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  busy?: boolean;
}

// Back and next at the foot of a step's side column, as in the mockup.
export function WizardNav({ onBack, onNext, nextLabel, nextDisabled = false, busy = false }: WizardNavProps) {
  return (
    <div className="acts esg-between">
      {onBack ? (
        <Button onClick={onBack} disabled={busy}>
          Back
        </Button>
      ) : (
        <span />
      )}
      {onNext && nextLabel ? (
        <Button variant="primary" onClick={onNext} disabled={nextDisabled || busy}>
          {nextLabel}
        </Button>
      ) : null}
    </div>
  );
}
