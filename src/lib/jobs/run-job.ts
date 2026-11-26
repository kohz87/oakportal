import { db } from "@/lib/db/client";
import { errorMessage } from "@/lib/log/error-message";
import { childLogger } from "./child-logger";
import { getJob } from "./get-job";
import { skipped } from "./skipped";
import type { RunJobOptions, RunJobOutcome } from "./types";
import { withAdvisoryLock } from "./with-advisory-lock";

const inProcess = new Set<string>();

// Runs a registered job once and records a JobRun row (RUNNING, then SUCCEEDED or FAILED).
// Only one process runs a given job at a time (Postgres advisory lock "job:<name>").
// A run that finds the job already running, here or in another process, is skipped and not recorded.
export async function runJob(name: string, options: RunJobOptions = {}): Promise<RunJobOutcome> {
  const job = getJob(name);
  if (!job) throw new Error('No job named "' + name + '" is registered.');
  if (inProcess.has(name)) return skipped("already running in this process");
  inProcess.add(name);
  try {
    const locked = await withAdvisoryLock("job:" + name, async (): Promise<RunJobOutcome> => {
      const run = await db.jobRun.create({
        data: { name, workspaceId: options.workspaceId ?? null, status: "RUNNING" },
      });
      const log = childLogger({ job: name, runId: run.id });
      try {
        const result = await job.handler({ runId: run.id, log });
        const detail = typeof result === "string" ? result : null;
        await db.jobRun.update({
          where: { id: run.id },
          data: { status: "SUCCEEDED", finishedAt: new Date(), detail },
        });
        log.info("job succeeded");
        return { status: "SUCCEEDED", runId: run.id, detail };
      } catch (err) {
        const message = errorMessage(err);
        await db.jobRun.update({
          where: { id: run.id },
          data: { status: "FAILED", finishedAt: new Date(), detail: message },
        });
        log.error("job failed", { error: message });
        return { status: "FAILED", runId: run.id, detail: message };
      }
    });
    return locked.ran ? locked.value : skipped("running in another process");
  } finally {
    inProcess.delete(name);
  }
}
