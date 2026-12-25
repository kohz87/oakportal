import type { JobStatus } from "@/generated/prisma/client";
import { PROBLEMS_PREFIX } from "./job-result";

export type JobHealth = "ok" | "problems" | "late" | "failed" | "waiting";

export interface JobStatusInput {
  intervalMs: number;
  last: { status: JobStatus; startedAt: Date; detail?: string | null } | null;
  // When any job first ran in this system; tells a new install from a stopped scheduler.
  firstRunAt: Date | null;
  now: Date;
}

const GRACE_MS = 60 * 60 * 1000;

// A job is late when it has missed two of its turns (plus an hour). A job that never ran is only late once the system is older than that.
export function judgeJobStatus(input: JobStatusInput): JobHealth {
  const allowed = input.intervalMs * 2 + GRACE_MS;
  if (!input.last) {
    if (!input.firstRunAt) return "waiting";
    return input.now.getTime() - input.firstRunAt.getTime() > allowed ? "late" : "waiting";
  }
  if (input.last.status === "FAILED") return "failed";
  if (input.now.getTime() - input.last.startedAt.getTime() > allowed) return "late";
  return input.last.detail?.startsWith(PROBLEMS_PREFIX) ? "problems" : "ok";
}
