import { join, resolve, sep } from "node:path";
import { importsFolder } from "./imports-folder";
import { isImportStoredPath } from "./is-import-stored-path";

// The absolute path of a stored import file. Refuses any value that is not a plain file name inside the imports folder.
export function resolveImportFile(storedPath: string, env: Record<string, string | undefined> = process.env): string {
  if (!isImportStoredPath(storedPath)) throw new Error("The stored import path is not allowed.");
  const folder = importsFolder(env);
  const full = resolve(join(folder, "..", storedPath));
  if (!full.startsWith(folder + sep)) throw new Error("The stored import path is not allowed.");
  return full;
}
