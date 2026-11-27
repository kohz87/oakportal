import { createReadStream } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { BackupImportError } from "./backup-import-error";
import { TABLE_ENTRY_PREFIX, TABLE_ENTRY_SUFFIX } from "./constants";
import type { FullBackupManifest } from "./manifest-schema";
import { parseRowLine } from "./parse-row-line";

// Streams the rows of one table. The table must be listed in the manifest, and the row count must match it at the end.
// Members named in preserveNumbers come back as their exact source text (for numeric and bigint columns).
export async function* readTableRows(
  stagingDir: string,
  manifest: FullBackupManifest,
  table: string,
  preserveNumbers: ReadonlySet<string> = new Set<string>(),
): AsyncGenerator<Record<string, unknown>> {
  const entry = manifest.tables.find((candidate) => candidate.name === table);
  if (entry === undefined) throw new BackupImportError("The backup has no table with that name");
  const lines = createInterface({
    input: createReadStream(join(stagingDir, TABLE_ENTRY_PREFIX + entry.name + TABLE_ENTRY_SUFFIX)),
    crlfDelay: Infinity,
  });
  let count = 0;
  for await (const line of lines) {
    if (line === "") continue;
    count += 1;
    yield parseRowLine(line, preserveNumbers);
  }
  if (count !== entry.rows) throw new BackupImportError("The backup table " + entry.name + " does not match its manifest");
}
