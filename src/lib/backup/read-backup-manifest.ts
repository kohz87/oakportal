import { MANIFEST_ENTRY } from "./backup-format";
import { manifestSchema, type BackupManifest } from "./manifest-schema";
import { readJsonBody } from "./restore/read-json-body";
import type { TarStreamEntry } from "./tar/tar-types";

// Reads a backup through to its end and returns its manifest. Anything that does not read as a backup of this format throws a plain
// Error; the caller turns that into a message for the person.
export async function readBackupManifest(entries: AsyncIterable<TarStreamEntry>): Promise<BackupManifest> {
  let found: unknown;
  for await (const entry of entries) if (entry.name === MANIFEST_ENTRY) found = await readJsonBody(entry.body);
  if (found === undefined) throw new Error("Backup has no manifest.");
  const parsed = manifestSchema.safeParse(found);
  if (!parsed.success) throw new Error("Backup manifest is not recognised.");
  return parsed.data;
}
