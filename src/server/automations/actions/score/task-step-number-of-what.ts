import { TASK_FROM_STEP_PATTERN } from "./hand-to-score-config-schema";

// The step number a "task_from_step:<n>" choice names (1-based, as shown on screen), or null for any other choice.
export function taskStepNumberOfWhat(what: string): number | null {
  const match = TASK_FROM_STEP_PATTERN.exec(what);
  return match ? Number(match[1]) : null;
}
