import path from "node:path";
import { Worker } from "node:worker_threads";
import { ValidationError } from "@/lib/errors";
import { MAX_MERGE_PAGES, MERGE_MEMORY_MB, MERGE_TIMEOUT_MS } from "./financial-constants";
import type { PlacedImage } from "./fit-image-to-page";

export interface MergeJobItem {
  name: string;
  kind: "PDF" | "PNG" | "JPEG";
  bytes: Uint8Array;
  // Where an image goes on its A4 page; set for images only.
  placed?: PlacedImage;
}

type WorkerReply = { ok: true; bytes: Uint8Array } | { ok: false; message: string; field: string };

// Merges in a worker thread with a memory limit and a time limit, so a bad file ends only the worker, never the server.
export function runMergeWorker(items: MergeJobItem[]): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const file = path.join(process.cwd(), "src", "server", "vault", "financial", "merge-worker.mjs");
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
      refuse(
        memory ? "These files need too much memory to merge. Upload them separately." : "The files could not be merged.",
        memory ? "Too large to merge." : "Could not merge.",
      );
    });
    worker.on("exit", () => refuse("The files could not be merged.", "Could not merge."));
  });
}
