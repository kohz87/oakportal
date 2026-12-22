import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { backupModelNames } from "@/lib/backup/backup-models";
import { dataEntryName } from "@/lib/backup/data-entry-name";
import { encodeNdjson } from "@/lib/backup/encode-ndjson";
import { fileEntryName } from "@/lib/backup/file-entry-name";
import { logger } from "@/lib/log/logger";
import { readStoredFile } from "@/lib/storage/read-file";
import { collectGeneratedAssets } from "@/server/migration-import/template-files/collect-generated-assets";
import { backupRowFilter } from "./backup-row-filter";
import { collectTemplateFiles } from "./collect-template-files";
import type { LeftOutTemplateFile, PackedTemplateFile } from "./packed-template-file";
import { readModelRows } from "./read-model-rows";
import { redactBackupRows } from "./redact-backup-rows";

// Models whose contentJson can point at a Word template file. A version keeps pointing at the file its template used then.
const WORD_FILE_MODELS: readonly string[] = ["DocumentTemplate", "TemplatePartial", "DocumentTemplateVersion", "TemplatePartialVersion"];

// Upper bound for the snapshot transaction that reads every model.
const BACKUP_READ_TIMEOUT_MS = 10 * 60 * 1000;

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
  // Word template files and generated documents' Word files, which have no stored-file row (see collectTemplateFiles).
  templateFiles: PackedTemplateFile[];
  missingTemplateFiles: LeftOutTemplateFile[];
  // Stored files whose bytes are not on disk: their rows are in the backup, their files are not.
  missingFiles: { storedFileId: string; key: string }[];
}

// Reads every exported model's rows (as NDJSON) and the bytes of every stored file in the workspace. A file that is missing on
// disk does not stop the backup: it is listed in missingFiles (id and key only) and left out.
export async function collectBackupPayload(ctx: Ctx): Promise<BackupPayload> {
  const scoped = getScopedDb(ctx);
  const models: Record<string, number> = {};
  const dataEntries: BackupPayload["dataEntries"] = [];
  // One read-only repeatable-read transaction: every model and the stored-file list come from the same snapshot, so a
  // document row never points at a stored-file row the backup missed. Only the database reads are inside it; file bytes are read after.
  const { storedFiles, templateJson, generatedAssets } = await scoped.$transaction(
    async (tx) => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      const templateJson: unknown[] = [];
      for (const model of backupModelNames()) {
        const rows = redactBackupRows(model, (await readModelRows(tx, model)) as Record<string, unknown>[]);
        if (WORD_FILE_MODELS.includes(model)) templateJson.push(...rows.map((row) => (row as { contentJson?: unknown }).contentJson));
        models[model] = rows.length;
        dataEntries.push({ name: dataEntryName(model), bytes: encodeNdjson(rows) });
      }
      const generated = await tx.generatedDocument.findMany({ select: { id: true, metadata: true } });
      return {
        generatedAssets: generated.flatMap((row) => collectGeneratedAssets(row.id, row.metadata)),
        storedFiles: await tx.storedFile.findMany({ where: backupRowFilter("StoredFile") }),
        templateJson,
      };
    },
    { isolationLevel: "RepeatableRead", timeout: BACKUP_READ_TIMEOUT_MS, maxWait: 30_000 },
  );
  const files: PackedFile[] = [];
  const missingFiles: BackupPayload["missingFiles"] = [];
  for (const row of storedFiles) {
    let read: Awaited<ReturnType<typeof readStoredFile>>;
    try {
      read = await readStoredFile(ctx, row.id);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
      logger.warn("A stored file is missing on disk and is left out of the backup", { storedFileId: row.id, key: row.storageKey });
      missingFiles.push({ storedFileId: row.id, key: row.storageKey });
      continue;
    }
    const { file, bytes } = read;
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
  const template = await collectTemplateFiles(ctx.workspaceId, templateJson, generatedAssets);
  return { models, dataEntries, files, templateFiles: template.packed, missingTemplateFiles: template.leftOut, missingFiles };
}
