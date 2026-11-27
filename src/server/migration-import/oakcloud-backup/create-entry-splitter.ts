import { closeSync } from "node:fs";
import { Transform } from "node:stream";
import { BackupImportError } from "./backup-import-error";
import type { ByteBudget } from "./create-byte-budget";
import { checkEntryName } from "./check-entry-name";
import { entryTargetPath } from "./entry-target";
import { parseEntryHeader, type EntryHeader } from "./entry-header";
import { openEntryFile } from "./open-entry-file";
import { writeAll } from "./write-all";

export interface EntrySplitter {
  stream: Transform;
  /** Names of the entries written so far, in archive order. */
  names: string[];
}

interface OpenEntry {
  fd: number;
  remaining: bigint;
}

// Splits the decompressed stream into named entries under stagingDir. Each name is checked and its size is counted
// against the budget before its file is opened, and every entry is written exclusively.
export function createEntrySplitter(stagingDir: string, budget: ByteBudget): EntrySplitter {
  const names: string[] = [];
  const seen = new Set<string>();
  let pending: Buffer = Buffer.alloc(0);
  let current: OpenEntry | null = null;

  const closeCurrent = (): void => {
    if (current !== null) closeSync(current.fd);
    current = null;
  };

  const openNext = (header: EntryHeader): void => {
    if (seen.has(header.name)) throw new BackupImportError("The backup repeats a file name");
    const segments = checkEntryName(header.name);
    budget.spend(header.size);
    seen.add(header.name);
    names.push(header.name);
    const fd = openEntryFile(entryTargetPath(stagingDir, segments));
    current = { fd, remaining: header.size };
    if (header.size === BigInt(0)) closeCurrent();
  };

  const stream = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      try {
        pending = pending.length > 0 ? Buffer.concat([pending, chunk]) : chunk;
        for (;;) {
          const open: OpenEntry | null = current;
          if (open !== null) {
            if (pending.length === 0) break;
            const take = open.remaining < BigInt(pending.length) ? Number(open.remaining) : pending.length;
            writeAll(open.fd, pending, take);
            open.remaining -= BigInt(take);
            pending = pending.subarray(take);
            if (open.remaining === BigInt(0)) closeCurrent();
            continue;
          }
          const header = parseEntryHeader(pending);
          if (header === null) break;
          pending = pending.subarray(header.length);
          openNext(header);
        }
        callback();
      } catch (error) {
        closeCurrent();
        callback(error as Error);
      }
    },
    flush(callback) {
      const incomplete = current !== null || pending.length > 0;
      closeCurrent();
      callback(incomplete ? new BackupImportError("The backup file is incomplete") : null);
    },
  });
  return { stream, names };
}
