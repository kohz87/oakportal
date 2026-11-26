"use client";

import { Button } from "@/components/ui";

export interface WizardNavProps {
  onBack?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
}

// Back and Next under a wizard step. Next is disabled until the step is complete.
export function WizardNav({ onBack, onNext, nextLabel = "Next", nextDisabled = false }: WizardNavProps) {
  return (
    <div className="acts">
      {onBack ? (
        <Button onClick={onBack}>Back</Button>
      ) : null}
      {onNext ? (
        <Button variant="primary" onClick={onNext} disabled={nextDisabled}>
          {nextLabel}
        </Button>
      ) : null}
    </div>
  );
}

