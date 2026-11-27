import { createWriteStream } from "node:fs";
import { Readable } from "node:stream";
import type { ReadableStream as NodeWebReadableStream } from "node:stream/web";
import { pipeline } from "node:stream/promises";
import { createUploadGuard } from "./create-upload-guard";

// Streams the request body to a new part file (mode 0600). No whole-file buffer: each chunk goes straight to disk.
// Rejects with UploadRefusedError when the guard refuses the body; the caller removes the part file.
export async function streamUploadToPartFile(
  body: ReadableStream<Uint8Array>,
  partPath: string,
  maxBytes: number,
): Promise<{ sha256: string; sizeBytes: number }> {
  const guard = createUploadGuard(maxBytes);
  const source = Readable.fromWeb(body as unknown as NodeWebReadableStream);
  await pipeline(source, guard.transform, createWriteStream(partPath, { flags: "wx", mode: 0o600 }));
  return guard.digest();
}
