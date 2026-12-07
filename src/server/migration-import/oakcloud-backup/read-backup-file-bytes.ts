import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { BackupImportError } from "./backup-import-error";
import { FILE_ENTRY_PREFIX } from "./constants";
import type { FullBackupManifest } from "./manifest-schema";
import { sha256Hex } from "@/server/vault/sha256-hex";
import { splitSafePath } from "./split-safe-path";

// Reads one stored file by its manifest key. The key must be listed in the manifest; the bytes must match its size and SHA-256.
export async function readBackupFileBytes(stagingDir: string, manifest: FullBackupManifest, key: string): Promise<Uint8Array> {
  const entry = manifest.files.find((candidate) => candidate.key === key);
  if (entry === undefined) throw new BackupImportError("The backup has no stored file with that key");
  const path = join(stagingDir, FILE_ENTRY_PREFIX, ...splitSafePath(entry.key));
  const info = await stat(path).catch(() => null);
  if (info === null || !info.isFile() || info.size !== entry.size) {
    throw new BackupImportError("A stored file in the backup is damaged");
  }
  const bytes = new Uint8Array(await readFile(path));
  if (sha256Hex(bytes) !== entry.sha256) throw new BackupImportError("A stored file in the backup does not match its checksum");
  return bytes;
}
