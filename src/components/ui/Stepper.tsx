"use client";

import { cx } from "./cx";

export interface StepperStep {
  n: number;
  label: string;
  disabled?: boolean;
  /** Why the step is closed, when it is not because an earlier step is unfinished. */
  disabledReason?: string;
}

export interface StepperProps {
  steps: readonly StepperStep[];
  current: number;
  onStep?: (n: number) => void;
}

const DONE_MARK = "✓";

export function Stepper({ steps, current, onStep }: StepperProps) {
  return (
    <div className="stepper">
      {steps.map((step) => {
        const state = step.n === current ? "on" : step.n < current ? "done" : undefined;
        return (
          <button
            key={step.n}
            type="button"
            className={cx("step", state)}
            aria-current={step.n === current ? "step" : undefined}
            disabled={step.disabled}
            title={step.disabled ? (step.disabledReason ?? "Finish the earlier steps first") : undefined}
            onClick={onStep ? () => onStep(step.n) : undefined}
          >
            <span className="n">{step.n < current ? DONE_MARK : step.n}</span>
            {step.label}
          </button>
        );
      })}
    </div>
  );
}
