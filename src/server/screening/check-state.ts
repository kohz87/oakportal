import type { ScreeningCheck, ScreeningRun } from "@/generated/prisma/client";
import { sentrowebErrorText } from "@/lib/screening/sentroweb-error-text";

export interface CheckState {
  /** While a run is under way for this name. */
  progress: "Checking now" | "Waiting" | null;
  /** The last check gave no result, and nothing was recorded since. isSearched: this name was tried; else the run stopped before it. */
  failure: { reason: string; isSearched: boolean } | null;
}

export type CheckWithRun = Pick<ScreeningCheck, "status" | "submittedAt" | "checkedAt" | "createdAt" | "errorCode"> & { run: Pick<ScreeningRun, "status" | "errorCode"> };

// Where the newest check of one name is. recordedAt: when its newest result was recorded, by a check or by hand; a failure before that says nothing any more.
export function checkState(newest: CheckWithRun | undefined, recordedAt: string | null): CheckState {
  if (!newest) return { progress: null, failure: null };
  const { status, submittedAt, checkedAt, createdAt, run } = newest;
  if (status === "NOT_RUN" && (run.status === "QUEUED" || run.status === "RUNNING")) return { progress: submittedAt ? "Checking now" : "Waiting", failure: null };
  if (status === "CLEAR" || status === "POSSIBLE_MATCH" || (recordedAt && recordedAt >= (checkedAt ?? createdAt).toISOString())) return { progress: null, failure: null };
  const isSearched = status === "ERROR";
  return { progress: null, failure: { reason: sentrowebErrorText(isSearched ? newest.errorCode : run.errorCode) ?? "The check could not finish.", isSearched } };
}
