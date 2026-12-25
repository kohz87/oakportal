import { gunzipStream } from "@/lib/backup/gunzip-stream";
import { readTarStream } from "@/lib/backup/tar/read-tar-stream";
import type { TarStreamEntry } from "@/lib/backup/tar/tar-types";
import { piecesOf } from "./pieces-of";

// The entries of a backup file held in memory, read the way the app reads one from disk.
export function entriesOf(gzipped: Uint8Array): AsyncIterable<TarStreamEntry> {
  return readTarStream(gunzipStream(piecesOf(gzipped)));
}
