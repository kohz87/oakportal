import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { backupModelNames } from "@/lib/backup/backup-models";
import { dataEntryName } from "@/lib/backup/data-entry-name";
import { encodeNdjson } from "@/lib/backup/encode-ndjson";
import { fileEntryName } from "@/lib/backup/file-entry-name";
import { readStoredFile } from "@/lib/storage/read-file";
import { readModelRows } from "./read-model-rows";
import { redactBackupRows } from "./redact-backup-rows";

export interface PackedFile {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  entry: string;
  bytes: Uint8Array;
}

export interface BackupPayload {
  models: Record<string, number>;
  dataEntries: { name: string; bytes: Uint8Array }[];
  files: PackedFile[];
}

// Reads every exported model's rows (as NDJSON) and the bytes of every stored file in the workspace.
export async function collectBackupPayload(ctx: Ctx): Promise<BackupPayload> {
  const scoped = getScopedDb(ctx);
  const models: Record<string, number> = {};
  const dataEntries: BackupPayload["dataEntries"] = [];
  for (const model of backupModelNames()) {
    const rows = redactBackupRows(model, (await readModelRows(scoped, model)) as Record<string, unknown>[]);
    models[model] = rows.length;
    dataEntries.push({ name: dataEntryName(model), bytes: encodeNdjson(rows) });
  }
  const storedFiles = await scoped.storedFile.findMany({ where: { workspaceBackups: { none: {} } } });
  const files: PackedFile[] = [];
  for (const row of storedFiles) {
    const { file, bytes } = await readStoredFile(ctx, row.id);
    files.push({
      id: file.id,
      name: file.name,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
      sha256: file.sha256,
      entry: fileEntryName(file.id),
      bytes,
    });
  }
  return { models, dataEntries, files };
}
