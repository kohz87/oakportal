import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import type { NewStoredFile } from "@/lib/storage/types";
import type { TarStreamEntry } from "../tar/tar-types";
import type { PlannedFile } from "./plan-restore-files";
import { undoPlacedFiles } from "./undo-placed-files";

export interface PlacedFiles {
  // Keys that had nothing on disk and now have their file.
  put: string[];
  // Files written beside a damaged or changed one, which stays as it is until the database has changed.
  waiting: { planned: PlannedFile; file: NewStoredFile }[];
}

// Before the database changes: reads the backup once more and writes the planned files, one at a time, each checked before it
// appears at its key. A file that takes the place of another only waits beside it. Returns what it wrote, so a failed restore can take it
// away again (undoPlacedFiles); if it fails itself, it does that here.
export async function placeRestoreFiles(files: ReadonlyMap<string, PlannedFile>, entries: () => AsyncIterable<TarStreamEntry>): Promise<PlacedFiles> {
  const placed: PlacedFiles = { put: [], waiting: [] };
  if (files.size === 0) return placed;
  const provider = getStorageProvider();
  const done = new Set<string>();
  try {
    for await (const entry of entries()) {
      const planned = files.get(entry.name);
      if (!planned) continue;
      const file = await provider.startFile(planned.key);
      try {
        const hash = createHash("sha256");
        const hashed = async function* (source: AsyncIterable<Uint8Array>) {
          for await (const piece of source) {
            hash.update(piece);
            yield piece;
          }
        };
        await pipeline(entry.body, hashed, createWriteStream(file.path));
        if (hash.digest("hex") !== planned.sha256) throw new Error("A file of the backup is not what it was when it was checked.");
        if (planned.replaces) placed.waiting.push({ planned, file });
        else if (await file.commit()) placed.put.push(planned.key);
        done.add(entry.name);
      } catch (err) {
        await file.discard();
        throw err;
      }
    }
    if (done.size !== files.size) throw new Error("The backup no longer holds every file it listed.");
  } catch (err) {
    await undoPlacedFiles(placed);
    throw err;
  }
  return placed;
}
