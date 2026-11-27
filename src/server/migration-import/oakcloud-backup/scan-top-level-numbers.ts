import { BackupImportError } from "./backup-import-error";
import { skipSpace } from "./skip-space";
import { skipString } from "./skip-string";
import { skipValue } from "./skip-value";

// Source text of the top-level number members named in wanted, exactly as row_to_json wrote them (for example "350.00").
// JSON.parse would turn these into doubles and lose the scale, so they are read from the line itself.
export function scanTopLevelNumbers(line: string, wanted: ReadonlySet<string>): Map<string, string> {
  const found = new Map<string, string>();
  let at = skipSpace(line, 0);
  if (line[at] !== "{") throw new BackupImportError("A table row in the backup is damaged");
  at = skipSpace(line, at + 1);
  while (line[at] !== "}") {
    const keyEnd = skipString(line, at);
    const key = JSON.parse(line.slice(at, keyEnd)) as string;
    at = skipSpace(line, keyEnd);
    if (line[at] !== ":") throw new BackupImportError("A table row in the backup is damaged");
    at = skipSpace(line, at + 1);
    const valueEnd = skipValue(line, at);
    const first = line[at];
    const isNumber = first === "-" || (first !== undefined && first >= "0" && first <= "9");
    if (wanted.has(key) && isNumber) found.set(key, line.slice(at, valueEnd));
    at = skipSpace(line, valueEnd);
    if (line[at] === ",") at = skipSpace(line, at + 1);
    else if (line[at] !== "}") throw new BackupImportError("A table row in the backup is damaged");
  }
  return found;
}
