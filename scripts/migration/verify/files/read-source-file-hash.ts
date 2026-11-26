import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { assertSafeKey } from "@/lib/storage/assert-safe-key";
import { sha256Hex } from "../../migrate/transform/storage-id";

export interface SourceFileHash {
  sha256: string;
  size: number;
}

// SHA-256 and size of an Oakcloud file under the uploads folder. Null when the file is not there or the key is unsafe.
export async function readSourceFileHash(uploadsDir: string, key: string): Promise<SourceFileHash | null> {
  try {
    assertSafeKey(key);
  } catch {
    return null;
  }
  const info = await stat(join(uploadsDir, key)).catch(() => null);
  if (!info || !info.isFile()) return null;
  const bytes = new Uint8Array(await readFile(join(uploadsDir, key)));
  return { sha256: sha256Hex(bytes), size: bytes.byteLength };
}
