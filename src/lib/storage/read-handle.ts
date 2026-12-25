import type { FileHandle } from "node:fs/promises";

const CHUNK_BYTES = 256 * 1024;

// The bytes of an open file from `start` to its end, in pieces, so a large file is never in memory as a whole. The caller closes the
// handle; reading the same handle again starts over.
export async function* readHandle(handle: FileHandle, start = 0): AsyncGenerator<Buffer, void, void> {
  let position = start;
  for (;;) {
    const { size } = await handle.stat();
    if (position >= size) return;
    const chunk = Buffer.allocUnsafe(Math.min(CHUNK_BYTES, size - position));
    const { bytesRead } = await handle.read(chunk, 0, chunk.length, position);
    if (bytesRead === 0) return;
    position += bytesRead;
    yield chunk.subarray(0, bytesRead);
  }
}
