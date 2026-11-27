import { resolve, sep } from "node:path";
import { BackupImportError } from "./backup-import-error";

// Resolves an entry's segments under the staging folder and refuses any path that leaves it.
export function entryTargetPath(stagingDir: string, segments: string[]): string {
  const root = resolve(stagingDir);
  const target = resolve(root, ...segments);
  if (!target.startsWith(root + sep)) throw new BackupImportError("The backup contains an unsafe file name");
  return target;
}
