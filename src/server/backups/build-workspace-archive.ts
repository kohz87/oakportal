import type { Ctx } from "@/lib/ctx/types";
import { buildManifest } from "@/lib/backup/build-manifest";
import { MANIFEST_ENTRY } from "@/lib/backup/backup-format";
import { encodeJsonBytes } from "@/lib/backup/encode-json-bytes";
import type { BackupManifest } from "@/lib/backup/manifest-schema";
import { buildTarArchive } from "@/lib/backup/tar/build-tar-archive";
import type { TarEntry } from "@/lib/backup/tar/tar-types";
import { collectBackupPayload } from "./collect-backup-payload";

export interface BuiltArchive {
  archive: Uint8Array;
  manifest: BackupManifest;
  dataBytes: number;
  fileBytes: number;
}

// The tar archive for one workspace: manifest first, then one NDJSON entry per model, then the stored files.
export async function buildWorkspaceArchive(
  ctx: Ctx,
  options: { createdAt: Date; schemaMigration: string | null },
): Promise<BuiltArchive> {
  const payload = await collectBackupPayload(ctx);
  const manifest = buildManifest({
    workspaceId: ctx.workspaceId,
    createdAt: options.createdAt,
    schemaMigration: options.schemaMigration,
    models: payload.models,
    missingFiles: payload.missingFiles,
    missingTemplateFiles: payload.missingTemplateFiles,
    templateFiles: payload.templateFiles.map(({ key, sizeBytes, sha256, entry }) => ({ key, sizeBytes, sha256, entry })),
    files: payload.files.map((file) => ({
      id: file.id,
      name: file.name,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
      sha256: file.sha256,
      entry: file.entry,
    })),
  });
  const mtime = Math.floor(options.createdAt.getTime() / 1000);
  const entries: TarEntry[] = [
    { name: MANIFEST_ENTRY, bytes: encodeJsonBytes(manifest), mtimeSeconds: mtime },
    ...payload.dataEntries.map((entry) => ({ ...entry, mtimeSeconds: mtime })),
    ...payload.files.map((file) => ({ name: file.entry, bytes: file.bytes, mtimeSeconds: mtime })),
    ...payload.templateFiles.map((file) => ({ name: file.entry, bytes: file.bytes, mtimeSeconds: mtime })),
  ];
  return {
    archive: buildTarArchive(entries),
    manifest,
    dataBytes: payload.dataEntries.reduce((sum, entry) => sum + entry.bytes.byteLength, 0),
    fileBytes: [...payload.files, ...payload.templateFiles].reduce((sum, file) => sum + file.bytes.byteLength, 0),
  };
}
