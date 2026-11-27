import type { PlacedImage } from "./fit-image-to-page";
import { startMergeWorker } from "./start-merge-worker";
import { acquireMergeSlot } from "./merge-worker-slot";

export interface MergeJobItem {
  name: string;
  kind: "PDF" | "PNG" | "JPEG";
  bytes: Uint8Array;
  // Where an image goes on its A4 page; set for images only.
  placed?: PlacedImage;
}

// Merges in a worker thread with a memory limit and a time limit, so a bad file ends only the worker, never the server.
// Only one merge runs at a time in the process; the others wait (up to 30 seconds, then a busy message).
export async function runMergeWorker(items: MergeJobItem[]): Promise<Uint8Array> {
  const release = await acquireMergeSlot();
  try {
    return await startMergeWorker(items);
  } finally {
    release();
  }
}
