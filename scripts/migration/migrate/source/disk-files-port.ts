import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { assertSafeKey } from "@/lib/storage/assert-safe-key";
import type { SourceFilesPort } from "./source-port";

// Stored files of the live Oakcloud install, read from its uploads folder (SOURCE_UPLOADS_DIR).
export function createDiskFilesPort(root: string): SourceFilesPort {
  return {
    async readFile(key: string, maxBytes: number): Promise<Uint8Array | null> {
      try {
        assertSafeKey(key);
      } catch {
        return null;
      }
      const path = join(root, key);
      const info = await stat(path).catch(() => null);
      if (info === null || !info.isFile() || info.size > maxBytes) return null;
      return new Uint8Array(await readFile(path));
    },
  };
}
