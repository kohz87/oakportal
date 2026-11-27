import { MANIFEST_ENTRY } from "@/lib/backup/backup-format";
import { manifestSchema, type BackupManifest } from "@/lib/backup/manifest-schema";
import { parseJsonBytes } from "@/lib/backup/restore/parse-json-bytes";
import { unpackBackup } from "@/lib/backup/restore/unpack-backup";
import { ValidationError } from "@/lib/errors";

// Opens a backup far enough to read its manifest, before anything else is done: a damaged, oversized or unreadable backup is
// refused with its reason. The unpacked bytes are not kept, so nothing big stays in memory afterwards.
export function readManifestOrRefuse(bytes: Uint8Array): BackupManifest {
  try {
    const entry = unpackBackup(bytes).find((item) => item.name === MANIFEST_ENTRY);
    const parsed = entry ? manifestSchema.safeParse(parseJsonBytes(entry.bytes)) : null;
    if (!parsed || !parsed.success) throw new Error("This backup file is damaged or is not an Oakportal workspace backup.");
    return parsed.data;
  } catch (err) {
    throw new ValidationError(err instanceof Error ? err.message : "This backup could not be read.");
  }
}
