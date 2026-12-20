import { createHash } from "node:crypto";
import { ACRA_MODELS, backupModelNames } from "../backup-models";
import { MANIFEST_ENTRY } from "../backup-format";
import { dataEntryName } from "../data-entry-name";
import { isRestorableWordFileKey } from "./is-restorable-word-file-key";
import { fileEntryName } from "../file-entry-name";
import { templateFileEntryName } from "../template-file-entry-name";
import { manifestSchema } from "../manifest-schema";
import { parseJsonBytes } from "./parse-json-bytes";
import { parseNdjsonRows } from "./parse-ndjson-rows";
import { restoreMaxBytes } from "./restore-max-bytes";
import type { RestoreArchive } from "./restore-types";
import { unpackBackup } from "./unpack-backup";

const DAMAGED = "This backup file is damaged or is not an Oakportal workspace backup.";

// Opens a backup (plain gzip bytes) and reads all of it: the manifest, the rows of every model and every stored file.
// Everything is checked before the live data is touched: the manifest names this workspace, every model's row count matches
// the manifest, every row belongs to this workspace, and every stored file is present with the size and SHA-256 the manifest says.
// A backup larger than maxBytes (uncompressed) is refused. A problem throws an Error whose message is fit to show.
export function readRestoreArchive(gzipped: Uint8Array, workspaceId: string, maxBytes: number = restoreMaxBytes()): RestoreArchive {
  const entries = unpackBackup(gzipped, maxBytes);
  const byName = new Map(entries.map((entry) => [entry.name, entry.bytes]));
  const manifestBytes = byName.get(MANIFEST_ENTRY);
  const parsed = manifestBytes ? manifestSchema.safeParse(parseJsonBytes(manifestBytes)) : null;
  if (!parsed || !parsed.success) throw new Error(DAMAGED);
  const manifest = parsed.data;
  if (manifest.workspaceId !== workspaceId) throw new Error("This backup belongs to another workspace.");
  const known = new Set(backupModelNames());
  for (const model of Object.keys(manifest.models)) {
    // An older backup may list the ACRA models, which backups no longer carry. They are skipped, and the current rows stay as they are.
    if (!known.has(model) && !ACRA_MODELS.includes(model)) throw new Error("This backup holds a kind of record this version does not know: " + model + ".");
  }
  const rows: RestoreArchive["rows"] = {};
  for (const model of known) {
    const bytes = byName.get(dataEntryName(model));
    const list = bytes ? parseNdjsonRows(bytes) : [];
    if (list.length !== (manifest.models[model] ?? 0)) throw new Error(DAMAGED);
    for (const row of list) {
      if (typeof row.workspaceId !== "string" || row.workspaceId !== workspaceId) {
        throw new Error("This backup holds records of another workspace, so it is not restored.");
      }
    }
    rows[model] = list;
  }
  const files = new Map<string, Uint8Array>();
  for (const file of manifest.files) {
    const bytes = byName.get(file.entry);
    if (!bytes || file.entry !== fileEntryName(file.id)) throw new Error(DAMAGED);
    if (bytes.byteLength !== file.sizeBytes || createHash("sha256").update(bytes).digest("hex") !== file.sha256) {
      throw new Error("A stored file in this backup does not match its checksum (" + file.name + "), so it is not restored.");
    }
    files.set(file.id, bytes);
  }
  const templateFiles = new Map<string, Uint8Array>();
  for (const file of manifest.templateFiles) {
    const bytes = byName.get(file.entry);
    if (!bytes || file.entry !== templateFileEntryName(file.key) || !isRestorableWordFileKey(workspaceId, file.key, rows.GeneratedDocument ?? [])) throw new Error(DAMAGED);
    if (bytes.byteLength !== file.sizeBytes || createHash("sha256").update(bytes).digest("hex") !== file.sha256) {
      throw new Error("A template file in this backup does not match its checksum, so it is not restored.");
    }
    templateFiles.set(file.key, bytes);
  }
  return { templateFiles, schemaMigration: manifest.schemaMigration, createdAt: manifest.createdAt, rows, files, fileCount: manifest.files.length, missingFileIds: new Set(manifest.missingFiles.map((item) => item.storedFileId)), absentModels: [...known].filter((model) => !(model in manifest.models)) };
}

