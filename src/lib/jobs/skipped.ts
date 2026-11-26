import type { RunJobOutcome } from "./types";

export function skipped(reason: string): RunJobOutcome {
  return { status: "SKIPPED", skipped: true, reason };
}
