import { logger } from "@/lib/log/logger";
import { firstNames } from "../first-names";
import type { PlacedFiles } from "./place-restore-files";

// After the database has changed: puts the backup's files in the place of the damaged or changed ones. Never throws, because the
// restore has already happened; returns the sentences for the person, with the stored files by name.
export async function replaceDamagedFiles(waiting: PlacedFiles["waiting"]): Promise<string[]> {
  const replaced: string[] = [];
  const failed: string[] = [];
  for (const { planned, file } of waiting) {
    try {
      await file.replace();
      // Word template files have no name here; the report counts them.
      if (planned.name) replaced.push(planned.name);
    } catch (err) {
      failed.push(planned.name || "a Word template file");
      logger.error("Restore could not replace a damaged file", { key: planned.key, reason: err instanceof Error ? err.message : "unknown" });
      await file.discard().catch(() => undefined);
    }
  }
  const notices: string[] = [];
  if (replaced.length > 0) notices.push("Files that were damaged or changed on disk were replaced by the copies in this backup: " + firstNames(replaced) + ".");
  if (failed.length > 0) notices.push("Files that are damaged or changed on disk could not be replaced and are still as they were: " + firstNames(failed) + ". The reason is in the server log.");
  return notices;
}
