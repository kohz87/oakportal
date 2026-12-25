import { hashChunks } from "@/lib/storage/hash-chunks";
import { MANIFEST_ENTRY } from "../backup-format";
import { backupModelNames } from "../backup-models";
import { dataEntryName } from "../data-entry-name";
import { manifestSchema, type BackupManifest } from "../manifest-schema";
import type { TarStreamEntry } from "../tar/tar-types";
import { parseNdjsonRows } from "./parse-ndjson-rows";
import { readJsonBody } from "./read-json-body";
import { restoreMaxBytes } from "./restore-max-bytes";
import type { BackupRow } from "./restore-types";
import { restoreTooLargeMessage } from "./restore-too-large-message";

export const DAMAGED_BACKUP_MESSAGE = "This backup file is damaged or is not an Oakportal workspace backup.";

export interface ArchiveContents {
  manifest: BackupManifest;
  // The rows of every kind of record this version knows, as the file holds them.
  rows: Map<string, BackupRow[]>;
  // What each file entry really is: its size and SHA-256. The bytes themselves are not kept.
  files: Map<string, { sizeBytes: number; sha256: string }>;
}

// Reads a whole backup once: the manifest and the rows into memory, and every file only through its checksum. The rows may be at most
// maxBytes of text; the files may be any size. A problem throws an Error whose message is fit to show.
export async function readArchiveContents(entries: AsyncIterable<TarStreamEntry>, maxBytes: number = restoreMaxBytes()): Promise<ArchiveContents> {
  const models = new Map(backupModelNames().map((model) => [dataEntryName(model), model]));
  const rows: ArchiveContents["rows"] = new Map();
  const files: ArchiveContents["files"] = new Map();
  let manifest: unknown = null;
  let rowBytes = 0;
  let isTooLarge = false;
  try {
    for await (const entry of entries) {
      const model = models.get(entry.name);
      if (entry.name === MANIFEST_ENTRY) {
        manifest = await readJsonBody(entry.body);
      } else if (model) {
        rowBytes += entry.sizeBytes;
        isTooLarge = rowBytes > maxBytes;
        if (isTooLarge) break;
        rows.set(model, await parseNdjsonRows(entry.body));
      } else if (!entry.name.startsWith("data/")) {
        files.set(entry.name, await hashChunks(entry.body));
      }
    }
  } catch {
    throw new Error(DAMAGED_BACKUP_MESSAGE);
  }
  if (isTooLarge) throw new Error(restoreTooLargeMessage(maxBytes));
  const parsed = manifestSchema.safeParse(manifest);
  if (!parsed.success) throw new Error(DAMAGED_BACKUP_MESSAGE);
  return { manifest: parsed.data, rows, files };
}
