import { gunzipBytes } from "../gunzip-bytes";
import { readTarEntries } from "../tar/read-tar-entries";
import type { TarEntry } from "../tar/tar-types";
import { restoreMaxBytes } from "./restore-max-bytes";
import { restoreTooLargeMessage } from "./restore-too-large-message";

const DAMAGED = "This backup file is damaged or is not an Oakportal workspace backup.";

// Gunzips and reads a backup's tar entries (views into one buffer, not copies). A backup over the restore limit is refused with
// its own message; anything else that does not read as an archive is reported as damaged.
export function unpackBackup(gzipped: Uint8Array, maxBytes: number = restoreMaxBytes()): TarEntry[] {
  try {
    return readTarEntries(gunzipBytes(gzipped, maxBytes));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ERR_BUFFER_TOO_LARGE") throw new Error(restoreTooLargeMessage(maxBytes));
    throw new Error(DAMAGED);
  }
}
