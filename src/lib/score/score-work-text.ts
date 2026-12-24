import { formatDateTime } from "@/lib/time/format-date-time";
import type { ScoreWorkState } from "./score-work-state";

const TEXTS: Record<ScoreWorkState, string> = {
  queued: "Waiting its turn",
  working: "Working on it",
  waiting: "Waiting for a person in Score",
  ended: "Finished",
};

// Where a job is up to. When Score did not say, only what is known: that it was sent, and when.
export function scoreWorkText(state: ScoreWorkState | null | undefined, sentAt: Date): string {
  return state ? TEXTS[state] : "Sent to Score " + formatDateTime(sentAt);
}
