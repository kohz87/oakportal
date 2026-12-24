import { HOUR_MS } from "@/lib/time/ms-constants";
import { SCORE_JOB_OPEN_HOURS } from "./score-work-types";

// Whether a job is too old to count as open without a word from Score.
export function isPastJobHours(createdAt: Date, now: Date): boolean {
  return createdAt.getTime() < now.getTime() - SCORE_JOB_OPEN_HOURS * HOUR_MS;
}
