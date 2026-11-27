import { Worker } from "node:worker_threads";
import { ValidationError } from "@/lib/errors";
import { logger } from "@/lib/log/logger";
import { MAX_MERGE_PAGES, MERGE_MEMORY_MB, MERGE_TIMEOUT_MS } from "./financial-constants";
import { resolveMergeWorkerPath } from "./merge-worker-path";
import type { MergeJobItem } from "./run-merge-worker";

type WorkerReply = { ok: true; bytes: Uint8Array } | { ok: false; message: string; field: string };

// Starts the worker thread for one merge (memory limit, time limit). Errors are logged with code and message only; the
// person gets a short refusal. Call it only while holding the merge slot (runMergeWorker does).
export function startMergeWorker(items: MergeJobItem[]): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    let file: string;
    try {
      file = resolveMergeWorkerPath();
    } catch (err) {
      logger.error("Merge worker file not found", { reason: err instanceof Error ? err.message : "unknown" });
      reject(new ValidationError("The files could not be merged.", { files: ["Could not merge."] }));
      return;
    }
    const worker = new Worker(file, {
      workerData: { items, maxPages: MAX_MERGE_PAGES },
      resourceLimits: { maxOldGenerationSizeMb: MERGE_MEMORY_MB },
    });
    let settled = false;
    const finish = (outcome: { bytes: Uint8Array } | { error: ValidationError }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      void worker.terminate();
      if ("error" in outcome) reject(outcome.error);
      else resolve(outcome.bytes);
    };
    const refuse = (message: string, field: string) => finish({ error: new ValidationError(message, { files: [field] }) });
    const timer = setTimeout(
      () => refuse("Merging took too long, so it was stopped. Upload the files separately.", "Too slow to merge."),
      MERGE_TIMEOUT_MS,
    );
    worker.on("message", (reply: WorkerReply) => {
      if (reply.ok) finish({ bytes: reply.bytes });
      else refuse(reply.message, reply.field);
    });
    worker.on("error", (err: NodeJS.ErrnoException) => {
      const memory = err.code === "ERR_WORKER_OUT_OF_MEMORY";
      logger.error("Merge worker failed", { code: err.code ?? err.name, reason: err.message.slice(0, 300) });
      refuse(
        memory ? "These files need too much memory to merge. Upload them separately." : "The files could not be merged.",
        memory ? "Too large to merge." : "Could not merge.",
      );
    });
    worker.on("exit", (code) => {
      if (!settled) logger.error("Merge worker exited early", { exitCode: code });
      refuse("The files could not be merged.", "Could not merge.");
    });
  });
}
