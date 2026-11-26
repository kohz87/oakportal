import { gunzipBytes } from "./gunzip-bytes";
import { MANIFEST_ENTRY } from "./backup-format";
import { manifestSchema, type BackupManifest } from "./manifest-schema";
import { readTarEntries } from "./tar/read-tar-entries";

// Opens a backup file (gzip of a tar archive) and returns its manifest. Anything that does not read as a
// backup of this format throws a plain Error; the caller turns that into a message for the person.
export function readBackupManifest(gzipped: Uint8Array): BackupManifest {
  const archive = gunzipBytes(gzipped);
  const entry = readTarEntries(archive).find((item) => item.name === MANIFEST_ENTRY);
  if (!entry) throw new Error("Backup has no manifest.");
  const parsed = manifestSchema.safeParse(JSON.parse(new TextDecoder().decode(entry.bytes)));
  if (!parsed.success) throw new Error("Backup manifest is not recognised.");
  return parsed.data;
}
