"use client";

import { Button } from "@/components/ui";

export interface WizardNavProps {
  onBack?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  /** Said under the buttons while Next is off, so the person knows what to do. */
  hint?: string;
}

// Back and Next for a wizard step. Next is disabled until the step is complete, and the hint says what is still needed.
export function WizardNav({ onBack, onNext, nextLabel = "Next", nextDisabled = false, hint }: WizardNavProps) {
  return (
    <>
      <div className="acts">
        {onBack ? <Button onClick={onBack}>Back</Button> : null}
        {onNext ? (
          <Button variant="primary" onClick={onNext} disabled={nextDisabled}>
            {nextLabel}
          </Button>
        ) : null}
      </div>
      {nextDisabled && hint ? (
        <p className="foot-note" role="status">
          {hint}
        </p>
      ) : null}
    </>
  );
}
