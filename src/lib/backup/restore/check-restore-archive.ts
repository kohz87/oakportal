import { ACRA_MODELS, backupModelNames } from "../backup-models";
import { fileEntryName } from "../file-entry-name";
import { templateFileEntryName } from "../template-file-entry-name";
import { isRestorableWordFileKey } from "./is-restorable-word-file-key";
import { DAMAGED_BACKUP_MESSAGE, type ArchiveContents } from "./read-archive-contents";
import type { PackedFile, RestoreArchive } from "./restore-types";

// Checks what was read from a backup before the live data is touched: the manifest names this workspace, every model's row count
// matches the manifest, every row belongs to this workspace, and every stored file is present with the size and SHA-256 the manifest
// says. A problem throws an Error whose message is fit to show.
export function checkRestoreArchive({ manifest, rows: read, files: found }: ArchiveContents, workspaceId: string): RestoreArchive {
  if (manifest.workspaceId !== workspaceId) throw new Error("This backup belongs to another workspace.");
  const known = new Set(backupModelNames());
  for (const model of Object.keys(manifest.models)) {
    // An older backup may list the ACRA models, which backups no longer carry. They are skipped, and the current rows stay as they are.
    if (!known.has(model) && !ACRA_MODELS.includes(model)) throw new Error("This backup holds a kind of record this version does not know: " + model + ".");
  }
  const rows: RestoreArchive["rows"] = {};
  for (const model of known) {
    const list = read.get(model) ?? [];
    if (list.length !== (manifest.models[model] ?? 0)) throw new Error(DAMAGED_BACKUP_MESSAGE);
    if (list.some((row) => row.workspaceId !== workspaceId)) {
      throw new Error("This backup holds records of another workspace, so it is not restored.");
    }
    rows[model] = list;
  }
  const isWhole = (file: PackedFile): boolean => found.get(file.entry)?.sizeBytes === file.sizeBytes && found.get(file.entry)?.sha256 === file.sha256;
  const files = new Map<string, PackedFile>();
  for (const file of manifest.files) {
    if (!found.has(file.entry) || file.entry !== fileEntryName(file.id)) throw new Error(DAMAGED_BACKUP_MESSAGE);
    if (!isWhole(file)) throw new Error("A stored file in this backup does not match its checksum (" + file.name + "), so it is not restored.");
    files.set(file.id, file);
  }
  const templateFiles = new Map<string, PackedFile>();
  for (const file of manifest.templateFiles) {
    if (!found.has(file.entry) || file.entry !== templateFileEntryName(file.key) || !isRestorableWordFileKey(workspaceId, file.key, rows.GeneratedDocument ?? [])) throw new Error(DAMAGED_BACKUP_MESSAGE);
    if (!isWhole(file)) throw new Error("A template file in this backup does not match its checksum, so it is not restored.");
    templateFiles.set(file.key, file);
  }
  return {
    schemaMigration: manifest.schemaMigration,
    createdAt: manifest.createdAt,
    rows,
    files,
    templateFiles,
    fileCount: manifest.files.length,
    missingFileIds: new Set(manifest.missingFiles.map((item) => item.storedFileId)),
    absentModels: [...known].filter((model) => !(model in manifest.models)),
  };
}
