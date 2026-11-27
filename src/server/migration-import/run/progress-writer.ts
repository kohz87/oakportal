import type { ImportProgress } from "../record/import-record-types";
import { updateImportRecord } from "../record/update-import-record";
import { db } from "@/lib/db/client";
import type { Prisma } from "@/generated/prisma/client";

export type ProgressWriter = {
  onProgress: (progress: ImportProgress) => void;
  settle: () => Promise<void>;
};

// Writes the engine's progress to the row, at most once per interval, so the page can show it from any process.
// Write failures are ignored: progress is cosmetic, the final state is written separately.
export function createProgressWriter(importId: string, minIntervalMs = 1000): ProgressWriter {
  let lastWrite = 0;
  let pending: Promise<unknown> = Promise.resolve();
  const onProgress = (progress: ImportProgress): void => {
    const now = Date.now();
    if (now - lastWrite < minIntervalMs) return;
    lastWrite = now;
    const value = JSON.parse(JSON.stringify(progress)) as Prisma.InputJsonValue;
    pending = pending
      .then(() => updateImportRecord(db, importId, { progressJson: value }))
      .catch(() => undefined);
  };
  return {
    onProgress,
    settle: async () => {
      await pending;
    },
  };
}
