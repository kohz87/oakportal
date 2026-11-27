import { createReadStream, statSync } from "node:fs";
import type { ArchiveEntry } from "./archive-entry";
import { entryHeaderBytes } from "./entry-header-bytes";

// Yields each entry's header and bytes in order. Names are written as given, so tests can build hostile archives on purpose.
export async function* entryChunks(entries: ArchiveEntry[]): AsyncGenerator<Buffer> {
  for (const entry of entries) {
    if (typeof entry.data === "string") {
      yield entryHeaderBytes(entry.name, statSync(entry.data).size);
      for await (const chunk of createReadStream(entry.data)) yield chunk as Buffer;
    } else {
      yield entryHeaderBytes(entry.name, entry.data.length);
      if (entry.data.length > 0) yield entry.data;
    }
  }
}
