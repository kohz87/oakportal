import { BackupImportError } from "./backup-import-error";

// Index just past the JSON string that starts at from.
export function skipString(line: string, from: number): number {
  if (line[from] !== '"') throw new BackupImportError("A table row in the backup is damaged");
  let at = from + 1;
  while (at < line.length && line[at] !== '"') at += line[at] === "\\" ? 2 : 1;
  if (at >= line.length) throw new BackupImportError("A table row in the backup is damaged");
  return at + 1;
}
