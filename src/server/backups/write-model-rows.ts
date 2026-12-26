import type { ArchiveWriter } from "@/lib/backup/archive-writer";
import { backupModelNames } from "@/lib/backup/backup-models";
import { dataEntryName } from "@/lib/backup/data-entry-name";
import { encodeNdjson } from "@/lib/backup/encode-ndjson";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { collectAgreementAssets } from "@/server/migration-import/template-files/collect-agreement-assets";
import { collectGeneratedAssets } from "@/server/migration-import/template-files/collect-generated-assets";
import { collectReplacedCopyAssets } from "@/server/migration-import/template-files/collect-replaced-copy-assets";
import { collectTemplateAssets } from "@/server/migration-import/template-files/collect-template-assets";
import type { TemplateAssetRef } from "@/server/migration-import/template-files/template-file-types";
import { backupRowFilter } from "./backup-row-filter";
import { readModelRows } from "./read-model-rows";
import { redactBackupRows } from "./redact-backup-rows";

// Models whose contentJson can point at a Word template file. A version keeps pointing at the file its template used then.
const WORD_FILE_MODELS: readonly string[] = ["DocumentTemplate", "TemplatePartial", "DocumentTemplateVersion", "TemplatePartialVersion"];

// Upper bound for the snapshot transaction that reads every model.
const BACKUP_READ_TIMEOUT_MS = 30 * 60 * 1000;

export interface BackupStoredFile {
  id: string;
  name: string;
  mimeType: string;
  sha256: string;
  storageKey: string;
  provider: string;
}

// Writes every exported model's rows as one NDJSON entry each, and returns the row counts and the files those rows point at. One
// read-only repeatable-read transaction: every model and the stored-file list come from the same snapshot, so a document row never
// points at a stored-file row the backup missed. Rows are read a page at a time and one model is in memory at most, as text.
export async function writeModelRows(ctx: Ctx, archive: ArchiveWriter) {
  return getScopedDb(ctx).$transaction(
    async (tx) => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      const models: Record<string, number> = {};
      const wordFiles: TemplateAssetRef[] = [];
      let dataBytes = 0;
      for (const model of backupModelNames()) {
        const pages: Uint8Array[] = [];
        let count = 0;
        for (let after: string | null = null; ; ) {
          const rows = await readModelRows(tx, model, after);
          if (rows.length === 0) break;
          count += rows.length;
          after = String(rows.at(-1)!.id);
          pages.push(encodeNdjson(redactBackupRows(model, rows)));
          if (WORD_FILE_MODELS.includes(model)) wordFiles.push(...rows.flatMap((row) => collectTemplateAssets(row.contentJson)));
          // An agreement can be the only one that still names the Word file of its scope of work, and the audit the only one once that copy was replaced.
          if (model === "ServiceAgreementItem") wordFiles.push(...rows.flatMap((row) => collectAgreementAssets(row.partialContentSnapshot)));
          if (model === "AuditLog") wordFiles.push(...rows.flatMap(collectReplacedCopyAssets));
          if (model === "GeneratedDocument") wordFiles.push(...rows.flatMap((row) => collectGeneratedAssets(String(row.id), row.metadata)));
        }
        const size = pages.reduce((sum, page) => sum + page.byteLength, 0);
        await archive.add(dataEntryName(model), size, pages);
        models[model] = count;
        dataBytes += size;
      }
      const storedFiles: BackupStoredFile[] = await tx.storedFile.findMany({
        where: backupRowFilter("StoredFile"),
        select: { id: true, name: true, mimeType: true, sha256: true, storageKey: true, provider: true },
      });
      return { models, dataBytes, storedFiles, wordFiles };
    },
    { isolationLevel: "RepeatableRead", timeout: BACKUP_READ_TIMEOUT_MS, maxWait: 30_000 },
  );
}
