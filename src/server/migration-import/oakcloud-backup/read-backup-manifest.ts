import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { BackupImportError } from "./backup-import-error";
import { MANIFEST_ENTRY, MAX_MANIFEST_BYTES } from "./constants";
import { checkManifestFormat } from "./check-manifest-format";
import { fullBackupManifestSchema, type FullBackupManifest } from "./manifest-schema";

// Reads manifest.json from the staging folder. Only runs after the archive's tag has been checked.
export async function readBackupManifest(stagingDir: string): Promise<FullBackupManifest> {
  const path = join(stagingDir, MANIFEST_ENTRY);
  const info = await stat(path).catch(() => null);
  if (info === null || !info.isFile()) throw new BackupImportError("The backup file has no manifest");
  if (info.size > MAX_MANIFEST_BYTES) throw new BackupImportError("The backup manifest is too large");
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(path, "utf8"));
  } catch {
    throw new BackupImportError("The backup manifest is damaged");
  }
  checkManifestFormat(raw);
  const parsed = fullBackupManifestSchema.safeParse(raw);
  if (!parsed.success) throw new BackupImportError("The backup manifest is not valid");
  return parsed.data;
}
