import { db } from "@/lib/db/client";
import { errorMessage } from "@/lib/log/error-message";
import { logger } from "@/lib/log/logger";
import { getJob } from "./registry";
import type { RunJobOptions, RunJobOutcome } from "./types";

const inProcess = new Set<string>();

// Runs a registered job once and records a JobRun row (RUNNING, then SUCCEEDED or FAILED).
// A run that starts while the same job is still running in this process is skipped and not recorded.
export async function runJob(name: string, options: RunJobOptions = {}): Promise<RunJobOutcome> {
  const job = getJob(name);
  if (!job) throw new Error('No job named "' + name + '" is registered.');
  if (inProcess.has(name)) {
    return { status: "SKIPPED", reason: "already running in this process" };
  }
  inProcess.add(name);
  try {
    const run = await db.jobRun.create({
      data: { name, workspaceId: options.workspaceId ?? null, status: "RUNNING" },
    });
    try {
      const result = await job.handler();
      const detail = typeof result === "string" ? result : null;
      await db.jobRun.update({
        where: { id: run.id },
        data: { status: "SUCCEEDED", finishedAt: new Date(), detail },
      });
      logger.info("job succeeded", { job: name, runId: run.id });
      return { status: "SUCCEEDED", runId: run.id, detail };
    } catch (err) {
      const message = errorMessage(err);
      await db.jobRun.update({
        where: { id: run.id },
        data: { status: "FAILED", finishedAt: new Date(), detail: message },
      });
      logger.error("job failed", { job: name, runId: run.id, error: message });
      return { status: "FAILED", runId: run.id, detail: message };
    }
  } finally {
    inProcess.delete(name);
  }
}
