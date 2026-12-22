import type { StepRunRowProps } from "./StepRunRow";
import { StepRunRow } from "./StepRunRow";

export interface RunTimelineProps {
  steps: StepRunRowProps["step"][];
  canApprove: boolean;
  canRetry?: boolean;
  paused?: boolean;
}

// The steps of one run in order. Each step shows its state in words; the steps after a dismissed one show as dismissed too.
export function RunTimeline({ steps, canApprove, canRetry, paused }: RunTimelineProps) {
  if (steps.length === 0) return <p className="foot-note">This run has no steps.</p>;
  return (
    <ol className="list">
      {steps.map((step) => (
        <StepRunRow key={step.id} step={step} canApprove={canApprove} canRetry={canRetry} paused={paused} />
      ))}
    </ol>
  );
}
