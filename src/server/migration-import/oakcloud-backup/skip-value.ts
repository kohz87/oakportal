import { BackupImportError } from "./backup-import-error";
import { skipString } from "./skip-string";

// Index just past any JSON value that starts at from: a string, a nested object or array, a number or a literal.
export function skipValue(line: string, from: number): number {
  const first = line[from];
  if (first === '"') return skipString(line, from);
  if (first === "{" || first === "[") {
    let depth = 0;
    let at = from;
    while (at < line.length) {
      const ch = line[at];
      if (ch === '"') {
        at = skipString(line, at);
        continue;
      }
      if (ch === "{" || ch === "[") depth += 1;
      if (ch === "}" || ch === "]") depth -= 1;
      at += 1;
      if (depth === 0) return at;
    }
    throw new BackupImportError("A table row in the backup is damaged");
  }
  let at = from;
  while (at < line.length && !",}] \t\r\n".includes(line[at])) at += 1;
  return at;
}
