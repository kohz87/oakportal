import type { FileHandle } from "node:fs/promises";
import { HEADER_BYTES, TAG_BYTES } from "./lock-constants";

// The first bytes of a backup file: a locked one's header and tag. Shorter when the file is.
export async function readLockStart(handle: FileHandle): Promise<Buffer> {
  const start = Buffer.alloc(HEADER_BYTES + TAG_BYTES);
  const { bytesRead } = await handle.read(start, 0, start.length, 0);
  return start.subarray(0, bytesRead);
}
